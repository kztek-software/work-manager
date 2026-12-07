using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;

namespace KztekWorkManagement.Mobile.Services
{
    public sealed record VoiceTaskDraft(
        string Title,
        string Description,
        string Priority,
        string Type,
        string? ContactName,
        string? ContactPhone,
        string? DueDateHint,
        IReadOnlyList<string> Subtasks);

    public sealed record VoiceToTaskPreviewResult(
        bool PreviewOnly,
        string Transcript,
        VoiceTaskDraft TaskDraft,
        string Provider,
        bool FallbackUsed);

    public interface IVoiceToTaskService
    {
        int MaxDurationSeconds { get; }

        /// <summary>
        /// Tạo mẫu biên độ sóng âm trực quan (0.15 .. 1.0) cho biểu đồ thu âm 10 giây.
        /// </summary>
        IReadOnlyList<double> GenerateWaveformSamples(int elapsedSeconds, int barCount = 16);

        /// <summary>
        /// Gửi đoạn âm thanh (<= 10s) hoặc transcript tới /api/ai/voice-to-task để bóc tách bản xem trước.
        /// Tự động fallback sang bộ phân tích tiếng Việt cục bộ nếu mất mạng hoặc API không sẵn sàng.
        /// </summary>
        Task<VoiceToTaskPreviewResult> AnalyzeVoiceAsync(
            string? transcript,
            byte[]? audioBytes = null,
            string? projectId = null,
            string mimeType = "audio/webm",
            CancellationToken ct = default);

        /// <summary>
        /// Bộ bóc tách nhanh lệnh giọng nói tiếng Việt chạy cục bộ (0ms, hỗ trợ offline hầm B3).
        /// </summary>
        VoiceToTaskPreviewResult ParseVietnameseHeuristic(string transcript);
    }

    /// <summary>
    /// Dịch vụ AI Voice-to-Task (10s) cho kỹ sư hiện trường (PLAN-09 A4):
    /// - Giới hạn ghi âm 10 giây để tối ưu dung lượng gửi Faster-Whisper LAN.
    /// - Luôn trả về bản xem trước (PreviewOnly = true) theo nguyên tắc Human-in-the-Loop (BR-12).
    /// </summary>
    public sealed class VoiceToTaskService : IVoiceToTaskService
    {
        private static readonly Regex PhonePattern = new(
            @"\b(0[35789]\d{8}|\+84[35789]\d{8})\b",
            RegexOptions.Compiled);

        private static readonly Regex ContactPattern = new(
            @"(?:anh|chị|chi|ông|ong|bà|ba|khách|khach|liên hệ|lien he)\s+([\p{L}]+(?:\s+[\p{L}]+)?)",
            RegexOptions.Compiled | RegexOptions.IgnoreCase);

        private readonly HttpClient? _http;
        private readonly Func<string?>? _tokenProvider;

        public int MaxDurationSeconds => 10;

        public VoiceToTaskService(HttpClient? http = null, Func<string?>? tokenProvider = null)
        {
            _http = http;
            _tokenProvider = tokenProvider;
        }

        public IReadOnlyList<double> GenerateWaveformSamples(int elapsedSeconds, int barCount = 16)
        {
            var clampedSec = Math.Clamp(elapsedSeconds, 0, MaxDurationSeconds);
            var count = Math.Clamp(barCount, 4, 32);
            var samples = new List<double>(count);

            for (var i = 0; i < count; i++)
            {
                var phase = (clampedSec * 0.85) + (i * 0.55);
                var wave = 0.25 + (0.70 * Math.Abs(Math.Sin(phase)));
                samples.Add(Math.Round(Math.Clamp(wave, 0.15, 1.0), 2));
            }

            return samples;
        }

        public async Task<VoiceToTaskPreviewResult> AnalyzeVoiceAsync(
            string? transcript,
            byte[]? audioBytes = null,
            string? projectId = null,
            string mimeType = "audio/webm",
            CancellationToken ct = default)
        {
            var cleanedTranscript = (transcript ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(cleanedTranscript) && (audioBytes == null || audioBytes.Length == 0))
            {
                throw new ArgumentException("Cần cung cấp đoạn thu âm hoặc nội dung giọng nói.");
            }

            if (_http != null)
            {
                try
                {
                    var payload = new Dictionary<string, object?>
                    {
                        ["transcript"] = string.IsNullOrEmpty(cleanedTranscript) ? null : cleanedTranscript,
                        ["audioBase64"] = audioBytes is { Length: > 0 } ? Convert.ToBase64String(audioBytes) : null,
                        ["mimeType"] = mimeType,
                        ["projectId"] = string.IsNullOrWhiteSpace(projectId) ? null : projectId
                    };

                    var json = JsonSerializer.Serialize(payload);
                    using var req = new HttpRequestMessage(HttpMethod.Post, "/api/ai/voice-to-task")
                    {
                        Content = new StringContent(json, Encoding.UTF8, "application/json")
                    };

                    var token = _tokenProvider?.Invoke();
                    if (!string.IsNullOrWhiteSpace(token))
                    {
                        req.Headers.TryAddWithoutValidation("Authorization", $"Bearer {token}");
                    }

                    using var resp = await _http.SendAsync(req, ct).ConfigureAwait(false);
                    if (resp.IsSuccessStatusCode)
                    {
                        var body = await resp.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
                        var parsed = TryParseApiResponse(body);
                        if (parsed != null)
                        {
                            return parsed;
                        }
                    }
                }
                catch (HttpRequestException)
                {
                    // Fallback cục bộ khi rớt mạng hầm B3
                }
                catch (TaskCanceledException) when (!ct.IsCancellationRequested)
                {
                    // Timeout 8s -> Fallback cục bộ
                }
            }

            var fallbackSource = string.IsNullOrEmpty(cleanedTranscript)
                ? "Ghi nhận sự cố hiện trường từ bản thu âm giọng nói"
                : cleanedTranscript;

            return ParseVietnameseHeuristic(fallbackSource);
        }

        public VoiceToTaskPreviewResult ParseVietnameseHeuristic(string transcript)
        {
            var text = (transcript ?? string.Empty).Trim();
            if (string.IsNullOrWhiteSpace(text))
            {
                text = "Công việc hiện trường mới";
            }

            var lower = text.ToLowerInvariant();
            var priority = "MEDIUM";
            if (lower.Contains("khẩn") || lower.Contains("khan") || lower.Contains("gấp") || lower.Contains("gap") || lower.Contains("urgent"))
            {
                priority = "URGENT";
            }
            else if (lower.Contains("ưu tiên cao") || lower.Contains("quan trọng") || lower.Contains("high"))
            {
                priority = "HIGH";
            }
            else if (lower.Contains("thấp") || lower.Contains("không gấp") || lower.Contains("low"))
            {
                priority = "LOW";
            }

            var type = (lower.Contains("lỗi") || lower.Contains("loi") || lower.Contains("hỏng") || lower.Contains("hong") || lower.Contains("sửa") || lower.Contains("sua") || lower.Contains("bug"))
                ? "BUG"
                : "TASK";

            string? phone = null;
            var phoneMatch = PhonePattern.Match(text);
            if (phoneMatch.Success)
            {
                phone = phoneMatch.Groups[1].Value;
            }

            string? contactName = null;
            var contactMatch = ContactPattern.Match(text);
            if (contactMatch.Success)
            {
                contactName = contactMatch.Groups[0].Value.Trim();
            }

            string? dueDateHint = null;
            if (lower.Contains("hôm nay") || lower.Contains("hom nay") || lower.Contains("chiều nay") || lower.Contains("chieu nay"))
            {
                dueDateHint = DateTimeOffset.Now.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            }
            else if (lower.Contains("ngày mai") || lower.Contains("ngay mai") || lower.Contains("sáng mai") || lower.Contains("sang mai"))
            {
                dueDateHint = DateTimeOffset.Now.AddDays(1).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            }
            else if (lower.Contains("tuần sau") || lower.Contains("tuan sau"))
            {
                dueDateHint = DateTimeOffset.Now.AddDays(7).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            }

            // Rút gọn tiêu đề sạch tối đa 90 ký tự
            var cleanTitle = PhonePattern.Replace(text, string.Empty).Trim();
            cleanTitle = Regex.Replace(cleanTitle, @"\s{2,}", " ").Trim(' ', ',', '.', '-', ':');
            if (cleanTitle.Length > 90)
            {
                cleanTitle = cleanTitle[..87].TrimEnd() + "...";
            }
            if (cleanTitle.Length < 2)
            {
                cleanTitle = "Công việc hiện trường";
            }

            var subtasks = new List<string>
            {
                "Kiểm tra thiết bị tại hiện trường và chụp ảnh GPS",
                "Cập nhật kết quả xử lý lên hệ thống KZTEK Work"
            };
            if (!string.IsNullOrEmpty(contactName) || !string.IsNullOrEmpty(phone))
            {
                subtasks.Insert(0, $"Liên hệ xác nhận hiện trường ({contactName ?? "Khách hàng"} {phone ?? string.Empty})".Trim());
            }

            return new VoiceToTaskPreviewResult(
                PreviewOnly: true,
                Transcript: text,
                TaskDraft: new VoiceTaskDraft(
                    Title: cleanTitle,
                    Description: text,
                    Priority: priority,
                    Type: type,
                    ContactName: contactName,
                    ContactPhone: phone,
                    DueDateHint: dueDateHint,
                    Subtasks: subtasks),
                Provider: "local-heuristic",
                FallbackUsed: true);
        }

        private static VoiceToTaskPreviewResult? TryParseApiResponse(string json)
        {
            try
            {
                using var doc = JsonDocument.Parse(json);
                var root = doc.RootElement;
                if (!root.TryGetProperty("taskDraft", out var draftEl))
                {
                    return null;
                }

                var subtasks = new List<string>();
                if (draftEl.TryGetProperty("subtasks", out var subEl) && subEl.ValueKind == JsonValueKind.Array)
                {
                    subtasks.AddRange(
                        subEl.EnumerateArray()
                            .Where(x => x.ValueKind == JsonValueKind.String)
                            .Select(x => x.GetString()!)
                            .Where(s => !string.IsNullOrWhiteSpace(s)));
                }

                var draft = new VoiceTaskDraft(
                    Title: draftEl.TryGetProperty("title", out var t) ? t.GetString() ?? "Công việc mới" : "Công việc mới",
                    Description: draftEl.TryGetProperty("description", out var d) ? d.GetString() ?? string.Empty : string.Empty,
                    Priority: draftEl.TryGetProperty("priority", out var p) ? p.GetString() ?? "MEDIUM" : "MEDIUM",
                    Type: draftEl.TryGetProperty("type", out var ty) ? ty.GetString() ?? "TASK" : "TASK",
                    ContactName: draftEl.TryGetProperty("contactName", out var cn) && cn.ValueKind == JsonValueKind.String ? cn.GetString() : null,
                    ContactPhone: draftEl.TryGetProperty("contactPhone", out var cp) && cp.ValueKind == JsonValueKind.String ? cp.GetString() : null,
                    DueDateHint: draftEl.TryGetProperty("dueDateHint", out var dd) && dd.ValueKind == JsonValueKind.String ? dd.GetString() : null,
                    Subtasks: subtasks);

                return new VoiceToTaskPreviewResult(
                    PreviewOnly: true,
                    Transcript: root.TryGetProperty("transcript", out var tr) ? tr.GetString() ?? string.Empty : string.Empty,
                    TaskDraft: draft,
                    Provider: root.TryGetProperty("provider", out var pr) ? pr.GetString() ?? "ollama-local" : "ollama-local",
                    FallbackUsed: root.TryGetProperty("fallbackUsed", out var fb) && fb.ValueKind == JsonValueKind.True);
            }
            catch (JsonException)
            {
                return null;
            }
        }
    }
}
