using System;
using System.Buffers;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using KztekWorkManagement.Mobile.Storage;

namespace KztekWorkManagement.Mobile.Services
{
    public sealed record ChunkedUploadResult(
        bool Completed,
        string SessionId,
        string? AttachmentId,
        int TotalChunks,
        int UploadedChunksCount,
        int NewlySentChunksCount,
        bool IdempotentReplay);

    /// <summary>
    /// Client tải tệp phân mảnh 1 MB (A4-FEAT-03 / EC-01):
    /// Khớp 100% 4 endpoints thực tế của server Bước 2.2:
    /// 1. POST /api/uploads/sessions (header Idempotency-Key)
    /// 2. HEAD /api/uploads/sessions/{id} (đọc X-Upload-Received-Chunks / X-Upload-Missing-Chunks)
    /// 3. PUT /api/uploads/sessions/{id}/chunk?chunkIndex=N (kèm X-Chunk-Sha256, dùng ArrayPool&lt;byte&gt;)
    /// 4. POST /api/uploads/sessions/{id} (hoàn tất &amp; ghép nối kèm expectedSha256)
    /// </summary>
    public sealed class ChunkedUploadClient : IPendingChunkUploadExecutor
    {
        public const int DefaultChunkSizeBytes = 1024 * 1024; // 1 MB

        private readonly HttpClient _http;
        private readonly LocalSqliteStore? _store;
        private readonly Func<string?> _tokenProvider;

        public ChunkedUploadClient(
            HttpClient http,
            LocalSqliteStore? store = null,
            Func<string?>? tokenProvider = null)
        {
            _http = http ?? throw new ArgumentNullException(nameof(http));
            _store = store;
            _tokenProvider = tokenProvider ?? (() => null);
        }

        public async Task<bool> UploadPendingAsync(
            PendingChunkUploadRecord record,
            Action<int>? onProgressPercent = null,
            CancellationToken ct = default)
        {
            try
            {
                var result = await UploadFileAsync(
                    localFilePath: record.LocalFilePath,
                    fileName: record.FileName,
                    mimeType: record.MimeType,
                    idempotencyKey: record.IdempotencyKey,
                    projectId: null,
                    taskId: record.TaskId,
                    ticketId: null,
                    chunkSizeBytes: record.ChunkSizeBytes > 0 ? record.ChunkSizeBytes : DefaultChunkSizeBytes,
                    existingSessionId: record.ServerSessionId,
                    uploadIdForPersistence: record.UploadId,
                    metadataJson: record.MetadataJson,
                    onProgressPercent: onProgressPercent,
                    ct: ct).ConfigureAwait(false);
                return result.Completed;
            }
            catch (HttpRequestException)
            {
                return false;
            }
            catch (TaskCanceledException)
            {
                return false;
            }
        }

        public async Task<ChunkedUploadResult> UploadFileAsync(
            string localFilePath,
            string fileName,
            string mimeType,
            string idempotencyKey,
            string? projectId = null,
            string? taskId = null,
            string? ticketId = null,
            int chunkSizeBytes = DefaultChunkSizeBytes,
            string? existingSessionId = null,
            string? uploadIdForPersistence = null,
            string? metadataJson = null,
            Action<int>? onProgressPercent = null,
            CancellationToken ct = default)
        {
            if (!File.Exists(localFilePath))
                throw new FileNotFoundException("Local field file not found.", localFilePath);

            var fileInfo = new FileInfo(localFilePath);
            var totalBytes = fileInfo.Length;
            var effectiveChunkSize = chunkSizeBytes > 0 ? chunkSizeBytes : DefaultChunkSizeBytes;
            var totalChunks = Math.Max(1, (int)Math.Ceiling(totalBytes / (double)effectiveChunkSize));

            var sessionId = existingSessionId;
            var receivedChunks = new SortedSet<int>();
            var alreadyCompleted = false;
            string? attachmentId = null;

            // Bước 1: Nếu đã có sessionId cục bộ, gọi HEAD để nối lại từ mảnh bị ngắt (vd: 60%)
            if (!string.IsNullOrWhiteSpace(sessionId))
            {
                var headResult = await ProbeSessionViaHeadAsync(sessionId, ct).ConfigureAwait(false);
                if (headResult.Found)
                {
                    foreach (var idx in headResult.ReceivedChunks) receivedChunks.Add(idx);
                    if (string.Equals(headResult.Status, "COMPLETED", StringComparison.OrdinalIgnoreCase))
                    {
                        alreadyCompleted = true;
                    }
                }
                else
                {
                    sessionId = null;
                }
            }

            // Bước 2: Nếu chưa có session, gọi POST /api/uploads/sessions kèm Idempotency-Key (72h)
            if (string.IsNullOrWhiteSpace(sessionId))
            {
                var init = await CreateOrResumeSessionAsync(
                    idempotencyKey, projectId, taskId, ticketId,
                    fileName, mimeType, totalBytes, effectiveChunkSize, metadataJson, ct).ConfigureAwait(false);

                sessionId = init.SessionId;
                foreach (var idx in init.ReceivedChunks) receivedChunks.Add(idx);
                alreadyCompleted = string.Equals(init.Status, "COMPLETED", StringComparison.OrdinalIgnoreCase);
                attachmentId = init.FinalAttachmentId;
            }

            if (_store != null && !string.IsNullOrWhiteSpace(uploadIdForPersistence))
            {
                await _store.UpdateChunkUploadProgressAsync(
                    uploadIdForPersistence,
                    sessionId,
                    receivedChunks.ToList(),
                    alreadyCompleted ? "DONE" : "UPLOADING",
                    ct).ConfigureAwait(false);
            }

            if (alreadyCompleted)
            {
                onProgressPercent?.Invoke(100);
                return new ChunkedUploadResult(true, sessionId!, attachmentId, totalChunks, totalChunks, 0, true);
            }

            // Bước 3: Chỉ tải các mảnh còn thiếu bằng ArrayPool<byte> (không nạp cả file vào RAM)
            var newlySent = 0;
            var buffer = ArrayPool<byte>.Shared.Rent(effectiveChunkSize);
            try
            {
                await using var stream = new FileStream(
                    localFilePath,
                    FileMode.Open,
                    FileAccess.Read,
                    FileShare.Read,
                    bufferSize: 64 * 1024,
                    useAsync: true);

                for (var chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++)
                {
                    ct.ThrowIfCancellationRequested();
                    if (receivedChunks.Contains(chunkIndex))
                    {
                        continue;
                    }

                    var offset = (long)chunkIndex * effectiveChunkSize;
                    stream.Seek(offset, SeekOrigin.Begin);
                    var bytesToRead = (int)Math.Min(effectiveChunkSize, totalBytes - offset);
                    var bytesRead = 0;
                    while (bytesRead < bytesToRead)
                    {
                        var n = await stream.ReadAsync(buffer.AsMemory(bytesRead, bytesToRead - bytesRead), ct).ConfigureAwait(false);
                        if (n == 0) break;
                        bytesRead += n;
                    }

                    var chunkHash = Convert.ToHexString(SHA256.HashData(buffer.AsSpan(0, bytesRead))).ToLowerInvariant();
                    using var content = new ByteArrayContent(buffer, 0, bytesRead);
                    content.Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream");

                    using var putReq = new HttpRequestMessage(
                        HttpMethod.Put,
                        $"api/uploads/sessions/{Uri.EscapeDataString(sessionId!)}/chunk?chunkIndex={chunkIndex}")
                    {
                        Content = content
                    };
                    AttachAuth(putReq);
                    putReq.Headers.TryAddWithoutValidation("X-Chunk-Index", chunkIndex.ToString(CultureInfo.InvariantCulture));
                    putReq.Headers.TryAddWithoutValidation("X-Chunk-Sha256", chunkHash);

                    using var putRes = await _http.SendAsync(putReq, ct).ConfigureAwait(false);
                    putRes.EnsureSuccessStatusCode();

                    receivedChunks.Add(chunkIndex);
                    newlySent++;

                    var pct = (int)Math.Round(receivedChunks.Count * 100.0 / totalChunks);
                    onProgressPercent?.Invoke(pct);

                    if (_store != null && !string.IsNullOrWhiteSpace(uploadIdForPersistence))
                    {
                        await _store.UpdateChunkUploadProgressAsync(
                            uploadIdForPersistence,
                            sessionId,
                            receivedChunks.ToList(),
                            "UPLOADING",
                            ct).ConfigureAwait(false);
                    }
                }
            }
            finally
            {
                ArrayPool<byte>.Shared.Return(buffer);
            }

            // Bước 4: Tính SHA-256 toàn tệp và gọi POST /api/uploads/sessions/{id} hoàn tất ghép nối
            string fileSha256;
            await using (var hashStream = new FileStream(localFilePath, FileMode.Open, FileAccess.Read, FileShare.Read, 64 * 1024, useAsync: true))
            {
                var hashBytes = await SHA256.HashDataAsync(hashStream, ct).ConfigureAwait(false);
                fileSha256 = Convert.ToHexString(hashBytes).ToLowerInvariant();
            }

            var completeBody = JsonSerializer.Serialize(new { expectedSha256 = fileSha256 });
            using var completeReq = new HttpRequestMessage(
                HttpMethod.Post,
                $"api/uploads/sessions/{Uri.EscapeDataString(sessionId!)}")
            {
                Content = new StringContent(completeBody, Encoding.UTF8, "application/json")
            };
            AttachAuth(completeReq);

            using var completeRes = await _http.SendAsync(completeReq, ct).ConfigureAwait(false);
            completeRes.EnsureSuccessStatusCode();
            var completeJson = await completeRes.Content.ReadAsStringAsync(ct).ConfigureAwait(false);

            var replay = false;
            using (var doc = JsonDocument.Parse(completeJson))
            {
                if (doc.RootElement.TryGetProperty("idempotentReplay", out var repEl) && repEl.ValueKind == JsonValueKind.True)
                    replay = true;
                if (doc.RootElement.TryGetProperty("attachment", out var attEl) &&
                    attEl.ValueKind == JsonValueKind.Object &&
                    attEl.TryGetProperty("id", out var idEl))
                {
                    attachmentId = idEl.GetString();
                }
            }

            if (_store != null && !string.IsNullOrWhiteSpace(uploadIdForPersistence))
            {
                await _store.UpdateChunkUploadProgressAsync(
                    uploadIdForPersistence,
                    sessionId,
                    receivedChunks.ToList(),
                    "DONE",
                    ct).ConfigureAwait(false);
            }

            onProgressPercent?.Invoke(100);
            return new ChunkedUploadResult(true, sessionId!, attachmentId, totalChunks, receivedChunks.Count, newlySent, replay);
        }

        private async Task<(bool Found, string Status, List<int> ReceivedChunks)> ProbeSessionViaHeadAsync(
            string sessionId,
            CancellationToken ct)
        {
            using var req = new HttpRequestMessage(HttpMethod.Head, $"api/uploads/sessions/{Uri.EscapeDataString(sessionId)}");
            AttachAuth(req);
            using var res = await _http.SendAsync(req, ct).ConfigureAwait(false);
            if (!res.IsSuccessStatusCode)
            {
                return (false, string.Empty, new List<int>());
            }

            var status = res.Headers.TryGetValues("X-Upload-Status", out var statusVals)
                ? statusVals.FirstOrDefault() ?? "UPLOADING"
                : "UPLOADING";

            var received = new List<int>();
            if (res.Headers.TryGetValues("X-Upload-Received-Chunks", out var recVals))
            {
                var csv = recVals.FirstOrDefault() ?? string.Empty;
                foreach (var part in csv.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
                {
                    if (int.TryParse(part, NumberStyles.Integer, CultureInfo.InvariantCulture, out var idx))
                    {
                        received.Add(idx);
                    }
                }
            }

            return (true, status, received);
        }

        private async Task<(string SessionId, string Status, List<int> ReceivedChunks, string? FinalAttachmentId)> CreateOrResumeSessionAsync(
            string idempotencyKey,
            string? projectId,
            string? taskId,
            string? ticketId,
            string fileName,
            string mimeType,
            long totalBytes,
            int chunkSizeBytes,
            string? metadataJson,
            CancellationToken ct)
        {
            object? metaObj = null;
            if (!string.IsNullOrWhiteSpace(metadataJson))
            {
                try { metaObj = JsonSerializer.Deserialize<JsonElement>(metadataJson); } catch { metaObj = null; }
            }

            var payload = JsonSerializer.Serialize(new
            {
                idempotencyKey,
                projectId,
                taskId,
                ticketId,
                fileName,
                mimeType,
                totalSizeBytes = totalBytes,
                chunkSizeBytes,
                metadataJson = metaObj
            });

            using var req = new HttpRequestMessage(HttpMethod.Post, "api/uploads/sessions")
            {
                Content = new StringContent(payload, Encoding.UTF8, "application/json")
            };
            AttachAuth(req);
            req.Headers.TryAddWithoutValidation("Idempotency-Key", idempotencyKey);

            using var res = await _http.SendAsync(req, ct).ConfigureAwait(false);
            res.EnsureSuccessStatusCode();
            var json = await res.Content.ReadAsStringAsync(ct).ConfigureAwait(false);

            using var doc = JsonDocument.Parse(json);
            var sessionEl = doc.RootElement.GetProperty("session");
            var id = sessionEl.GetProperty("id").GetString() ?? throw new InvalidOperationException("Missing session.id");
            var status = sessionEl.TryGetProperty("status", out var stEl) ? stEl.GetString() ?? "UPLOADING" : "UPLOADING";
            var finalAtt = sessionEl.TryGetProperty("finalAttachmentId", out var attEl) && attEl.ValueKind == JsonValueKind.String
                ? attEl.GetString()
                : null;

            var received = new List<int>();
            if (sessionEl.TryGetProperty("receivedChunks", out var recEl) && recEl.ValueKind == JsonValueKind.Array)
            {
                foreach (var item in recEl.EnumerateArray())
                {
                    if (item.TryGetInt32(out var idx)) received.Add(idx);
                }
            }

            return (id, status, received, finalAtt);
        }

        private void AttachAuth(HttpRequestMessage req)
        {
            var token = _tokenProvider();
            if (!string.IsNullOrWhiteSpace(token))
            {
                req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            }
        }
    }
}
