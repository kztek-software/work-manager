using System;
using System.Collections.Generic;
using System.Net.Http;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

namespace KztekWorkManagement.Mobile.Storage
{
    public sealed record OfflineSyncProgress(
        bool IsOffline,
        int TotalPending,
        int CompletedCount,
        int ProgressPercent,
        string StatusMessage);

    public sealed record OfflineSyncSummary(
        int SyncedMutations,
        int SyncedUploads,
        int RemainingPending,
        int ConflictCount,
        bool HadNetworkInterruption);

    /// <summary>
    /// Giao diện thực thi mutation nền (hỗ trợ DI & Headless Unit Test không phụ thuộc mạng thật).
    /// </summary>
    public interface IOfflineMutationTransport
    {
        Task<(bool Success, int StatusCode)> SendMutationAsync(OfflineMutationRecord mutation, CancellationToken ct = default);
    }

    /// <summary>
    /// Giao diện thực thi tải mảnh nền cho PendingChunkUploads.
    /// </summary>
    public interface IPendingChunkUploadExecutor
    {
        Task<bool> UploadPendingAsync(PendingChunkUploadRecord record, Action<int>? onProgressPercent = null, CancellationToken ct = default);
    }

    public sealed class HttpOfflineMutationTransport : IOfflineMutationTransport
    {
        private readonly HttpClient _http;
        private readonly Func<string?> _tokenProvider;

        public HttpOfflineMutationTransport(HttpClient http, Func<string?> tokenProvider)
        {
            _http = http;
            _tokenProvider = tokenProvider;
        }

        public async Task<(bool Success, int StatusCode)> SendMutationAsync(OfflineMutationRecord mutation, CancellationToken ct = default)
        {
            try
            {
                using var request = new HttpRequestMessage(new HttpMethod(mutation.Method), mutation.Endpoint)
                {
                    Content = new StringContent(mutation.PayloadJson, Encoding.UTF8, "application/json")
                };
                request.Headers.TryAddWithoutValidation("Idempotency-Key", mutation.IdempotencyKey);
                var token = _tokenProvider();
                if (!string.IsNullOrWhiteSpace(token))
                {
                    request.Headers.TryAddWithoutValidation("Authorization", $"Bearer {token}");
                }

                using var response = await _http.SendAsync(request, ct).ConfigureAwait(false);
                var code = (int)response.StatusCode;
                return (response.IsSuccessStatusCode, code);
            }
            catch (HttpRequestException)
            {
                return (false, 0);
            }
            catch (TaskCanceledException)
            {
                return (false, 0);
            }
        }
    }

    /// <summary>
    /// Dịch vụ hàng đợi Zero-Network Field UX (A4-FEAT-03):
    /// - Lưu tức thì < 30ms vào SQLite WAL, tuyệt đối không bật hộp thoại lỗi mạng chặn kỹ sư.
    /// - Đồng bộ nền tuần tự theo Idempotency-Key khi có sóng trở lại.
    /// </summary>
    public sealed class OfflineMutationQueueService
    {
        private readonly LocalSqliteStore _store;
        private readonly IOfflineMutationTransport _mutationTransport;
        private readonly IPendingChunkUploadExecutor? _uploadExecutor;
        private readonly SemaphoreSlim _syncLock = new(1, 1);

        public event Action<OfflineSyncProgress>? ProgressChanged;

        public OfflineMutationQueueService(
            LocalSqliteStore store,
            IOfflineMutationTransport mutationTransport,
            IPendingChunkUploadExecutor? uploadExecutor = null)
        {
            _store = store;
            _mutationTransport = mutationTransport;
            _uploadExecutor = uploadExecutor;
        }

        /// <summary>
        /// Ghi nhanh thay đổi (trạng thái, checklist, ghi chú) vào SQLite WAL mà không chờ mạng.
        /// </summary>
        public async Task<long> QueueLocalMutationAsync(
            string entityType,
            string entityId,
            string method,
            string endpoint,
            string payloadJson,
            int baseVersion = 1,
            string? idempotencyKey = null,
            CancellationToken ct = default)
        {
            var key = string.IsNullOrWhiteSpace(idempotencyKey)
                ? $"mut-{entityType}-{entityId}-{Guid.NewGuid():N}"
                : idempotencyKey;

            var queueId = await _store.EnqueueMutationAsync(
                key, entityType, entityId, method, endpoint, payloadJson, baseVersion, ct).ConfigureAwait(false);

            var counts = await _store.GetPendingCountsAsync(ct).ConfigureAwait(false);
            var total = counts.PendingMutations + counts.PendingUploads;
            ProgressChanged?.Invoke(new OfflineSyncProgress(
                IsOffline: true,
                TotalPending: total,
                CompletedCount: 0,
                ProgressPercent: 0,
                StatusMessage: $"Đã lưu cục bộ ({total} mục chờ đồng bộ)"));

            return queueId;
        }

        /// <summary>
        /// Ghi nhanh ảnh GPS / chữ ký số vào bảng PendingChunkUploads để đồng bộ nền theo mảnh 1 MB.
        /// </summary>
        public async Task QueueChunkUploadAsync(PendingChunkUploadRecord upload, CancellationToken ct = default)
        {
            await _store.UpsertPendingChunkUploadAsync(upload, ct).ConfigureAwait(false);
            var counts = await _store.GetPendingCountsAsync(ct).ConfigureAwait(false);
            var total = counts.PendingMutations + counts.PendingUploads;
            ProgressChanged?.Invoke(new OfflineSyncProgress(
                IsOffline: true,
                TotalPending: total,
                CompletedCount: 0,
                ProgressPercent: 0,
                StatusMessage: $"Đã lưu tệp hiện trường ({total} mục chờ đồng bộ)"));
        }

        /// <summary>
        /// Chạy đồng bộ nền toàn bộ hàng đợi. Nếu rớt mạng giữa chừng, dừng êm không ném ngoại lệ chặn UI.
        /// </summary>
        public async Task<OfflineSyncSummary> SyncAllPendingAsync(CancellationToken ct = default)
        {
            await _syncLock.WaitAsync(ct).ConfigureAwait(false);
            try
            {
                var mutations = await _store.GetPendingMutationsAsync(ct).ConfigureAwait(false);
                var uploads = await _store.GetPendingChunkUploadsAsync(ct).ConfigureAwait(false);
                var total = mutations.Count + uploads.Count;

                if (total == 0)
                {
                    ProgressChanged?.Invoke(new OfflineSyncProgress(false, 0, 0, 100, "Đã đồng bộ đầy đủ"));
                    return new OfflineSyncSummary(0, 0, 0, 0, false);
                }

                var syncedMutations = 0;
                var syncedUploads = 0;
                var conflicts = 0;
                var completed = 0;
                var networkDropped = false;

                foreach (var mut in mutations)
                {
                    ct.ThrowIfCancellationRequested();
                    await _store.MarkMutationStatusAsync(mut.QueueId, "SYNCING", false, ct).ConfigureAwait(false);
                    var (success, statusCode) = await _mutationTransport.SendMutationAsync(mut, ct).ConfigureAwait(false);

                    if (success)
                    {
                        await _store.MarkMutationStatusAsync(mut.QueueId, "DONE", false, ct).ConfigureAwait(false);
                        syncedMutations++;
                        completed++;
                    }
                    else if (statusCode == 409)
                    {
                        await _store.MarkMutationStatusAsync(mut.QueueId, "CONFLICT", false, ct).ConfigureAwait(false);
                        conflicts++;
                        completed++;
                    }
                    else if (statusCode == 0 || statusCode >= 500)
                    {
                        await _store.MarkMutationStatusAsync(mut.QueueId, "PENDING", true, ct).ConfigureAwait(false);
                        networkDropped = true;
                        break;
                    }
                    else
                    {
                        await _store.MarkMutationStatusAsync(mut.QueueId, "PENDING", true, ct).ConfigureAwait(false);
                    }

                    var pct = (int)Math.Round(completed * 100.0 / total);
                    ProgressChanged?.Invoke(new OfflineSyncProgress(
                        IsOffline: false,
                        TotalPending: total,
                        CompletedCount: completed,
                        ProgressPercent: pct,
                        StatusMessage: $"Đang đồng bộ {completed}/{total} mục ({pct}%)"));
                }

                if (!networkDropped && _uploadExecutor != null)
                {
                    foreach (var up in uploads)
                    {
                        ct.ThrowIfCancellationRequested();
                        var ok = await _uploadExecutor.UploadPendingAsync(
                            up,
                            chunkPct =>
                            {
                                var overallPct = Math.Min(99, (int)Math.Round(((completed + chunkPct / 100.0) / total) * 100.0));
                                ProgressChanged?.Invoke(new OfflineSyncProgress(
                                    IsOffline: false,
                                    TotalPending: total,
                                    CompletedCount: completed,
                                    ProgressPercent: overallPct,
                                    StatusMessage: $"Đang tải {up.FileName}: {chunkPct}%"));
                            },
                            ct).ConfigureAwait(false);

                        if (ok)
                        {
                            syncedUploads++;
                            completed++;
                        }
                        else
                        {
                            networkDropped = true;
                            break;
                        }
                    }
                }

                var remainingCounts = await _store.GetPendingCountsAsync(ct).ConfigureAwait(false);
                var remaining = remainingCounts.PendingMutations + remainingCounts.PendingUploads;
                var finalPct = total == 0 ? 100 : (int)Math.Round(completed * 100.0 / total);

                ProgressChanged?.Invoke(new OfflineSyncProgress(
                    IsOffline: networkDropped,
                    TotalPending: remaining,
                    CompletedCount: completed,
                    ProgressPercent: remaining == 0 ? 100 : finalPct,
                    StatusMessage: remaining == 0
                        ? "Đã đồng bộ 100% dữ liệu hiện trường"
                        : $"Tạm dừng đồng bộ — còn {remaining} mục chờ sóng"));

                return new OfflineSyncSummary(syncedMutations, syncedUploads, remaining, conflicts, networkDropped);
            }
            finally
            {
                _syncLock.Release();
            }
        }
    }
}
