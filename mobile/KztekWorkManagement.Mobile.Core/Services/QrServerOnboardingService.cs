using System;
using System.Diagnostics;
using System.Net.Http;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;

namespace KztekWorkManagement.Mobile.Services
{
    public sealed record QrServerOnboardingConfig(
        bool IsValid,
        string ServerUrl,
        string OrganizationName,
        string? ErrorMessage);

    public sealed record ServerHealthCheckResult(
        bool IsHealthy,
        int StatusCode,
        long LatencyMs,
        string Message);

    public interface IQrServerOnboardingService
    {
        QrServerOnboardingConfig ParseOnboardingPayload(string? rawPayload);
        Task<ServerHealthCheckResult> CheckHealthAsync(string serverUrl, CancellationToken ct = default);
    }

    /// <summary>
    /// Bộ giải mã QR cấu hình nhanh máy chủ LAN/Cloud từ trang Web /mobile (A4-FEAT-04):
    /// Hỗ trợ 3 định dạng:
    /// 1. URI chuẩn: kztek-work://onboard?server=http%3A%2F%2F192.168.1.50%3A3000&amp;name=KZTEK%20LAN
    /// 2. JSON payload: {"type":"kztek-onboard","serverUrl":"http://192.168.1.50:3000","orgName":"KZTEK"}
    /// 3. URL trực tiếp: http(s)://...
    /// </summary>
    public sealed class QrServerOnboardingService : IQrServerOnboardingService
    {
        public const int HealthTimeoutMs = 2000;

        private readonly HttpClient _http;

        public QrServerOnboardingService(HttpClient? http = null)
        {
            _http = http ?? new HttpClient();
        }

        public QrServerOnboardingConfig ParseOnboardingPayload(string? rawPayload)
        {
            var trimmed = (rawPayload ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(trimmed))
            {
                return new QrServerOnboardingConfig(false, string.Empty, string.Empty, "Mã QR cấu hình máy chủ không được để trống.");
            }

            // 1. Định dạng URI kztek-work://onboard?server=...&name=...
            if (trimmed.StartsWith("kztek-work://", StringComparison.OrdinalIgnoreCase))
            {
                if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var customUri) ||
                    !string.Equals(customUri.Host, "onboard", StringComparison.OrdinalIgnoreCase))
                {
                    return new QrServerOnboardingConfig(false, string.Empty, string.Empty, "URI kztek-work không đúng cấu trúc onboard.");
                }

                var (server, name) = ParseQuery(customUri.Query);
                return ValidateNormalizedServer(server, string.IsNullOrWhiteSpace(name) ? "KZTEK Work Server" : name);
            }

            // 2. Định dạng JSON payload
            if (trimmed.StartsWith("{", StringComparison.Ordinal))
            {
                try
                {
                    using var doc = JsonDocument.Parse(trimmed);
                    var root = doc.RootElement;
                    string? server = null;
                    if (root.TryGetProperty("serverUrl", out var su) && su.ValueKind == JsonValueKind.String)
                    {
                        server = su.GetString();
                    }
                    else if (root.TryGetProperty("server", out var sv) && sv.ValueKind == JsonValueKind.String)
                    {
                        server = sv.GetString();
                    }

                    var org = root.TryGetProperty("orgName", out var on) && on.ValueKind == JsonValueKind.String
                        ? on.GetString() ?? "KZTEK Work Server"
                        : "KZTEK Work Server";

                    return ValidateNormalizedServer(server, org);
                }
                catch (JsonException)
                {
                    return new QrServerOnboardingConfig(false, string.Empty, string.Empty, "JSON cấu hình QR không hợp lệ.");
                }
            }

            // 3. URL trực tiếp http(s)://
            return ValidateNormalizedServer(trimmed, "KZTEK Work Server");
        }

        public async Task<ServerHealthCheckResult> CheckHealthAsync(string serverUrl, CancellationToken ct = default)
        {
            var validated = ValidateNormalizedServer(serverUrl, "KZTEK");
            if (!validated.IsValid)
            {
                return new ServerHealthCheckResult(false, 0, 0, validated.ErrorMessage ?? "Địa chỉ máy chủ không hợp lệ.");
            }

            var healthEndpoint = $"{validated.ServerUrl}/api/health";
            var sw = Stopwatch.StartNew();
            using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeoutCts.CancelAfter(HealthTimeoutMs);

            try
            {
                using var resp = await _http.GetAsync(healthEndpoint, timeoutCts.Token).ConfigureAwait(false);
                sw.Stop();
                var code = (int)resp.StatusCode;
                if (resp.IsSuccessStatusCode)
                {
                    return new ServerHealthCheckResult(
                        true,
                        code,
                        sw.ElapsedMilliseconds,
                        $"Kết nối thành công ({sw.ElapsedMilliseconds} ms)");
                }

                return new ServerHealthCheckResult(
                    false,
                    code,
                    sw.ElapsedMilliseconds,
                    $"Máy chủ phản hồi mã lỗi HTTP {code}");
            }
            catch (OperationCanceledException) when (!ct.IsCancellationRequested)
            {
                sw.Stop();
                return new ServerHealthCheckResult(false, 0, sw.ElapsedMilliseconds, "Quá thời gian kiểm tra kết nối (2 giây).");
            }
            catch (HttpRequestException ex)
            {
                sw.Stop();
                return new ServerHealthCheckResult(false, 0, sw.ElapsedMilliseconds, $"Không thể kết nối máy chủ: {ex.Message}");
            }
        }

        private static QrServerOnboardingConfig ValidateNormalizedServer(string? rawServerUrl, string orgName)
        {
            var candidate = (rawServerUrl ?? string.Empty).Trim().TrimEnd('/');
            if (!Uri.TryCreate(candidate, UriKind.Absolute, out var uri) ||
                (!string.Equals(uri.Scheme, "http", StringComparison.OrdinalIgnoreCase) &&
                 !string.Equals(uri.Scheme, "https", StringComparison.OrdinalIgnoreCase)) ||
                string.IsNullOrWhiteSpace(uri.Host))
            {
                return new QrServerOnboardingConfig(false, string.Empty, string.Empty, "Địa chỉ máy chủ phải dùng giao thức http:// hoặc https:// hợp lệ.");
            }

            var normalized = $"{uri.Scheme.ToLowerInvariant()}://{uri.Host}{(uri.IsDefaultPort ? string.Empty : ":" + uri.Port)}{uri.AbsolutePath.TrimEnd('/')}";
            return new QrServerOnboardingConfig(true, normalized, orgName.Trim(), null);
        }

        private static (string? Server, string? Name) ParseQuery(string query)
        {
            string? server = null;
            string? name = null;

            var q = query.TrimStart('?');
            if (string.IsNullOrEmpty(q)) return (null, null);

            foreach (var part in q.Split('&', StringSplitOptions.RemoveEmptyEntries))
            {
                var idx = part.IndexOf('=');
                if (idx <= 0) continue;

                var key = Uri.UnescapeDataString(part[..idx]).Trim().ToLowerInvariant();
                var val = Uri.UnescapeDataString(part[(idx + 1)..]).Trim();

                if (key is "server" or "serverurl" or "url")
                {
                    server = val;
                }
                else if (key is "name" or "org" or "orgname")
                {
                    name = val;
                }
            }

            return (server, name);
        }
    }
}
