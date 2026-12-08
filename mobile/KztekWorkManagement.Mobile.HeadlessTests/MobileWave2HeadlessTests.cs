using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Headless.XUnit;
using Avalonia.Media;
using Avalonia.VisualTree;
using KztekComponentAvalonia.Controls;
using KztekWorkManagement.Mobile.Services;
using KztekWorkManagement.Mobile.Storage;
using KztekWorkManagement.Mobile.Styles;
using KztekWorkManagement.Mobile.ViewModels;
using KztekWorkManagement.Mobile.Views;
using SkiaSharp;
using Xunit;

namespace KztekWorkManagement.Mobile.HeadlessTests
{
    public class MobileWave2HeadlessTests
    {
        private static byte[] CreateSampleJpegBytes(int width = 320, int height = 240)
        {
            using var surface = SKSurface.Create(new SKImageInfo(width, height, SKColorType.Rgba8888, SKAlphaType.Premul));
            surface.Canvas.Clear(new SKColor(37, 28, 83));
            using var paint = new SKPaint { Color = SKColors.OrangeRed, IsAntialias = true };
            surface.Canvas.DrawCircle(width / 2f, height / 2f, 48f, paint);
            using var img = surface.Snapshot();
            using var data = img.Encode(SKEncodedImageFormat.Jpeg, 80);
            return data.ToArray();
        }

        [Fact]
        public async Task LocalSqliteStore_EnablesWalMode_Creates5Tables_AndPassesB3Basement4HourOfflineDrill()
        {
            var tempDir = Path.Combine(Path.GetTempPath(), $"kztek-b3-drill-{Guid.NewGuid():N}");
            Directory.CreateDirectory(tempDir);
            var dbPath = Path.Combine(tempDir, "field-offline.db");

            try
            {
                using var store = new LocalSqliteStore(dbPath);
                await store.InitializeAsync();

                // 1. Xác nhận PRAGMA journal_mode = WAL & đủ 5 bảng cục bộ
                var journalMode = await store.GetJournalModeAsync();
                Assert.Equal("wal", journalMode.ToLowerInvariant());

                var tables = await store.GetTableNamesAsync();
                Assert.Contains("CachedProjects", tables);
                Assert.Contains("CachedTasks", tables);
                Assert.Contains("CachedSopDocs", tables);
                Assert.Contains("OfflineMutationQueue", tables);
                Assert.Contains("PendingChunkUploads", tables);

                // Cache Project, Task & SOP Doc để đọc offline dưới hầm B3
                await store.UpsertProjectAsync(new CachedProjectRecord("proj-b3", "B3", "Tầng Hầm B3 Vincom", DateTimeOffset.UtcNow.ToString("O"), "{}"));
                await store.UpsertTaskAsync(new CachedTaskRecord("task-1", "proj-b3", "B3-01", "IN_PROGRESS", 1, DateTimeOffset.UtcNow.ToString("O"), "{}"));
                await store.UpsertSopDocAsync(new CachedSopDocRecord("sop-1", "proj-b3", "SOP Kiểm tra Barie Hầm B3", "# Quy trình kiểm tra", 2, DateTimeOffset.UtcNow.ToString("O")));

                Assert.Single(await store.GetProjectsAsync());
                Assert.Single(await store.GetTasksAsync("proj-b3"));
                Assert.Single(await store.GetSopDocsAsync("proj-b3"));

                // 2. Diễn tập mất mạng hầm B3 4 giờ: 20 updates + 10 ảnh GPS + 2 chữ ký số
                var receivedMutationKeys = new HashSet<string>();
                var receivedUploadKeys = new HashSet<string>();
                var duplicateMutationAttempts = 0;
                var duplicateUploadAttempts = 0;

                var fakeMutationTransport = new DelegateMutationTransport(mut =>
                {
                    if (!receivedMutationKeys.Add(mut.IdempotencyKey))
                    {
                        duplicateMutationAttempts++;
                    }
                    return Task.FromResult((true, 200));
                });

                var fakeUploadExecutor = new DelegateUploadExecutor(async (rec, progress) =>
                {
                    if (!receivedUploadKeys.Add(rec.IdempotencyKey))
                    {
                        duplicateUploadAttempts++;
                    }
                    progress?.Invoke(100);
                    await store.UpdateChunkUploadProgressAsync(rec.UploadId, $"sess-{rec.UploadId}", new[] { 0 }, "DONE");
                    return true;
                });

                var queueService = new OfflineMutationQueueService(store, fakeMutationTransport, fakeUploadExecutor);

                var sw = Stopwatch.StartNew();
                for (var i = 1; i <= 20; i++)
                {
                    await queueService.QueueLocalMutationAsync(
                        entityType: "Task",
                        entityId: $"task-{i}",
                        method: "PATCH",
                        endpoint: $"/api/tasks/task-{i}",
                        payloadJson: $"{{\"status\":\"IN_PROGRESS\",\"progressPercent\":{i * 5}}}",
                        baseVersion: 1,
                        idempotencyKey: $"b3-mut-{i:D2}");
                }
                sw.Stop();
                // Ghi 20 bản ghi cục bộ phải cực nhanh (trung bình < 30ms/lần)
                Assert.True(sw.ElapsedMilliseconds / 20.0 < 30.0, $"Avg write latency too high: {sw.ElapsedMilliseconds / 20.0}ms");

                for (var p = 1; p <= 10; p++)
                {
                    await queueService.QueueChunkUploadAsync(new PendingChunkUploadRecord(
                        UploadId: $"photo-{p:D2}",
                        IdempotencyKey: $"b3-photo-{p:D2}",
                        TaskId: "task-1",
                        LocalFilePath: Path.Combine(tempDir, $"gps-{p:D2}.jpg"),
                        FileName: $"gps-{p:D2}.jpg",
                        MimeType: "image/jpeg",
                        TotalBytes: 256_000,
                        ChunkSizeBytes: ChunkedUploadClient.DefaultChunkSizeBytes,
                        UploadedChunks: new List<int>(),
                        ServerSessionId: null,
                        MetadataJson: "{\"gps\":\"21.0285,105.8542\"}",
                        Status: "PENDING"));
                }

                for (var s = 1; s <= 2; s++)
                {
                    await queueService.QueueChunkUploadAsync(new PendingChunkUploadRecord(
                        UploadId: $"sig-{s:D2}",
                        IdempotencyKey: $"b3-sig-{s:D2}",
                        TaskId: "task-1",
                        LocalFilePath: Path.Combine(tempDir, $"signature-{s:D2}.png"),
                        FileName: $"signature-{s:D2}.png",
                        MimeType: "image/png",
                        TotalBytes: 42_000,
                        ChunkSizeBytes: ChunkedUploadClient.DefaultChunkSizeBytes,
                        UploadedChunks: new List<int>(),
                        ServerSessionId: null,
                        MetadataJson: "{\"type\":\"digital_signature\"}",
                        Status: "PENDING"));
                }

                var pendingBefore = await store.GetPendingCountsAsync();
                Assert.Equal(20, pendingBefore.PendingMutations);
                Assert.Equal(12, pendingBefore.PendingUploads);

                // 3. Có sóng trở lại → Đồng bộ 100%, chạy lại lần 2 không nhân bản
                var summary = await queueService.SyncAllPendingAsync();
                Assert.Equal(20, summary.SyncedMutations);
                Assert.Equal(12, summary.SyncedUploads);
                Assert.Equal(0, summary.RemainingPending);
                Assert.False(summary.HadNetworkInterruption);

                var replaySummary = await queueService.SyncAllPendingAsync();
                Assert.Equal(0, replaySummary.SyncedMutations);
                Assert.Equal(0, replaySummary.SyncedUploads);
                Assert.Equal(0, duplicateMutationAttempts);
                Assert.Equal(0, duplicateUploadAttempts);
            }
            finally
            {
                try { Directory.Delete(tempDir, recursive: true); } catch { /* ignore cleanup lock */ }
            }
        }

        [Fact]
        public async Task ChunkedUploadClient_Splits1MbChunks_AndResumesFrom60PercentWithoutReuploadingOrDuplicating()
        {
            var tempDir = Path.Combine(Path.GetTempPath(), $"kztek-chunk-{Guid.NewGuid():N}");
            Directory.CreateDirectory(tempDir);
            var filePath = Path.Combine(tempDir, "field-photo-5mb.bin");
            var dbPath = Path.Combine(tempDir, "chunk-store.db");

            try
            {
                // Tạo tệp 5 MB (5 mảnh x 1 MB)
                var totalBytes = 5 * ChunkedUploadClient.DefaultChunkSizeBytes;
                var raw = new byte[totalBytes];
                new Random(42).NextBytes(raw);
                await File.WriteAllBytesAsync(filePath, raw);

                // Fake server ngắt sóng ngay sau khi nhận mảnh 2 (3/5 = 60%)
                var handler = new FakeChunkServerHandler(failOnPutChunkIndexOnce: 3);
                using var http = new HttpClient(handler) { BaseAddress = new Uri("https://work.kztek.local/") };
                using var store = new LocalSqliteStore(dbPath);
                await store.InitializeAsync();

                var uploadRecord = new PendingChunkUploadRecord(
                    UploadId: "up-5mb",
                    IdempotencyKey: "idem-field-5mb-001",
                    TaskId: "task-b3-1",
                    LocalFilePath: filePath,
                    FileName: "field-photo-5mb.bin",
                    MimeType: "application/octet-stream",
                    TotalBytes: totalBytes,
                    ChunkSizeBytes: ChunkedUploadClient.DefaultChunkSizeBytes,
                    UploadedChunks: new List<int>(),
                    ServerSessionId: null,
                    MetadataJson: "{}",
                    Status: "PENDING");
                await store.UpsertPendingChunkUploadAsync(uploadRecord);

                var client = new ChunkedUploadClient(http, store, () => "jwt-token");

                // Lần 1: rớt mạng tại 60% (đã tải xong mảnh 0, 1, 2; mảnh 3 lỗi mạng)
                await Assert.ThrowsAsync<HttpRequestException>(() => client.UploadFileAsync(
                    localFilePath: filePath,
                    fileName: uploadRecord.FileName,
                    mimeType: uploadRecord.MimeType,
                    idempotencyKey: uploadRecord.IdempotencyKey,
                    taskId: uploadRecord.TaskId,
                    uploadIdForPersistence: uploadRecord.UploadId));

                Assert.Equal(new[] { 0, 1, 2 }, handler.ReceivedChunks.OrderBy(x => x).ToArray());

                // Đọc lại ServerSessionId đã lưu bền vững trong SQLite
                var persisted = (await store.GetPendingChunkUploadsAsync()).Single();
                Assert.NotNull(persisted.ServerSessionId);
                Assert.Equal(new[] { 0, 1, 2 }, persisted.UploadedChunks);

                // Lần 2: Có sóng trở lại → gọi HEAD lấy mảnh thiếu, CHỈ tải mảnh 3 và 4 (không tải lại 0, 1, 2)
                var putCountBeforeResume = handler.TotalPutRequests;
                var result = await client.UploadFileAsync(
                    localFilePath: filePath,
                    fileName: persisted.FileName,
                    mimeType: persisted.MimeType,
                    idempotencyKey: persisted.IdempotencyKey,
                    taskId: persisted.TaskId,
                    existingSessionId: persisted.ServerSessionId,
                    uploadIdForPersistence: persisted.UploadId);

                Assert.True(result.Completed);
                Assert.Equal(5, result.TotalChunks);
                Assert.Equal(5, result.UploadedChunksCount);
                Assert.Equal(2, result.NewlySentChunksCount);
                Assert.True(handler.HeadRequestsCount >= 1);
                Assert.Equal(putCountBeforeResume + 2, handler.TotalPutRequests);
                Assert.Equal("att-001", result.AttachmentId);

                // Lần 3: Gọi lại với cùng Idempotency-Key → IdempotentReplay = true, 0 mảnh tải thêm
                var replay = await client.UploadFileAsync(
                    localFilePath: filePath,
                    fileName: persisted.FileName,
                    mimeType: persisted.MimeType,
                    idempotencyKey: persisted.IdempotencyKey,
                    taskId: persisted.TaskId);

                Assert.True(replay.Completed);
                Assert.True(replay.IdempotentReplay);
                Assert.Equal(0, replay.NewlySentChunksCount);
                Assert.Equal(1, handler.CompletedAttachmentsCount);
            }
            finally
            {
                try { Directory.Delete(tempDir, recursive: true); } catch { /* ignore */ }
            }
        }

        [Fact]
        public async Task SkiaWatermarkProcessor_ReusesSingleBitmapZeroLoh_AndClockTamperGuardCatches5MinRollback()
        {
            var currentTickMs = 1_000_000L;
            var anchorServerUtc = new DateTimeOffset(2026, 12, 7, 8, 0, 0, TimeSpan.Zero);
            var deviceUtc = anchorServerUtc;

            var guard = new ClockTamperGuard(
                tickProvider: () => currentTickMs,
                deviceClockProvider: () => deviceUtc);
            guard.AnchorServerTime(anchorServerUtc);

            using var processor = new SkiaWatermarkProcessor(guard, targetWidth: 640, targetHeight: 480);
            var samplePhoto = CreateSampleJpegBytes();
            var meta = new WatermarkMetadataRequest("KZ-B3", "KZ-101", 21.02851, 105.85422, 6.0, "Kỹ sư Minh");

            // 1. Chụp liên tiếp 10 ảnh hiện trường bình thường → chỉ cấp phát đúng 1 SKBitmap (GOTCHA G009)
            for (var i = 0; i < 10; i++)
            {
                currentTickMs += 5_000;
                deviceUtc = anchorServerUtc.AddMilliseconds(currentTickMs - 1_000_000L);
                var stamped = await processor.StampAsync(samplePhoto, meta);
                Assert.NotEmpty(stamped.ImageBytes);
                Assert.Equal(64, stamped.Sha256Hex.Length);
                Assert.False(stamped.ClockTampered);
                Assert.Contains("KZ-B3 • KZ-101 • GPS 21.02851,105.85422 ±6m", stamped.WatermarkLine);
                Assert.Contains("Kỹ sư Minh", stamped.WatermarkLine);
            }

            Assert.Equal(1, processor.BitmapAllocationCount);
            Assert.Equal(10, processor.ProcessedCount);

            // 2. Giả lập kỹ sư chỉnh lùi giờ thiết bị 12 phút (> 5 phút: BR-14 / EC-10)
            currentTickMs += 60_000; // +1 phút thực tế
            deviceUtc = deviceUtc.AddMinutes(-12); // lùi 12 phút
            var tamperedResult = await processor.StampAsync(samplePhoto, meta);

            Assert.True(tamperedResult.ClockTampered);
            Assert.NotNull(tamperedResult.TamperWarning);
            Assert.Contains("CẢNH BÁO LỆCH GIỜ", tamperedResult.TamperWarning);
            Assert.Equal(1, processor.BitmapAllocationCount);
        }

        [Fact]
        public void QrScannerService_ParsesCabinetQrPayloadsAccurately()
        {
            IQrScannerService scanner = new QrScannerService();

            var r1 = scanner.ParsePayload("KZTEK:PROJECT:proj-b3:TASK:task-42");
            Assert.True(r1.IsValid);
            Assert.Equal("proj-b3", r1.ProjectId);
            Assert.Equal("task-42", r1.TaskId);

            var r2 = scanner.ParsePayload("KZTEK:ASSET:BARIE-B3-04");
            Assert.True(r2.IsValid);
            Assert.Equal("BARIE-B3-04", r2.AssetCode);

            var r3 = scanner.ParsePayload("https://work.kztek.net/projects/proj-99/board?task=task-77");
            Assert.True(r3.IsValid);
            Assert.Equal("proj-99", r3.ProjectId);
            Assert.Equal("task-77", r3.TaskId);

            var invalid = scanner.ParsePayload("RANDOM-TEXT-NOT-KZTEK");
            Assert.False(invalid.IsValid);
        }

        [AvaloniaFact]
        public void FieldSolarTheme_And_FieldUserControls_ComplyWithRuleR9_G008_AndContrast16_2()
        {
            // 1. Kiểm định tỷ lệ tương phản Field Solar (#0F172A trên #FFFFFF >= 16.2:1)
            var contrast = FieldThemeVariants.ComputeContrastRatio(Color.Parse("#0F172A"), Color.Parse("#FFFFFF"));
            Assert.True(contrast >= 16.2, $"Field Solar contrast expected >= 16.2:1, got {contrast:F2}:1");

            // 2. MainView đặt OfflineSyncBannerView ở Grid.Row="1", TopBar ở Row 0, BottomNav ở Row 3
            var vm = new MainViewModel { IsLoggedIn = true };
            var mainView = new MainView { DataContext = vm };
            var mainWin = new Window
            {
                Width = 412,
                Height = 860,
                RequestedThemeVariant = FieldThemeVariants.FieldSolar,
                Content = mainView
            };
            mainWin.Show();

            try
            {
                var banner = mainView.FindControl<OfflineSyncBannerView>("PART_OfflineSyncBanner");
                Assert.NotNull(banner);
                Assert.Equal(1, Grid.GetRow(banner!));
                banner.ApplyProgress(new OfflineSyncProgress(true, 12, 3, 25, "Đang đồng bộ 3/12 mục (25%)"));
                Assert.True(banner.IsOffline);
                Assert.Equal(25, banner.ProgressPercent);
            }
            finally
            {
                mainWin.Close();
            }

            // 3. Kiểm tra 4 UserControl hiện trường (G008 ClipToBounds=True, nút >= 48px/52px, SignaturePad PNG+SHA-256)
            var contactCard = new FieldContactCardView { ContactName = "Anh Hùng (BQL Tòa nhà)", ContactPhone = "0909 123 456" };
            var toolkitBar = new FieldToolkitBarView();
            var cameraView = new KzWatermarkCameraView();
            var sigPad = new DigitalSignaturePadView();

            var hostPanel = new StackPanel { Spacing = 10 };
            hostPanel.Children.Add(contactCard);
            hostPanel.Children.Add(toolkitBar);
            hostPanel.Children.Add(cameraView);
            hostPanel.Children.Add(sigPad);

            var fieldWin = new Window
            {
                Width = 412,
                Height = 960,
                RequestedThemeVariant = FieldThemeVariants.FieldSolar,
                Content = new ScrollViewer { Content = hostPanel }
            };
            fieldWin.Show();

            try
            {
                // Mọi KzCard phải bật ClipToBounds=True (GOTCHA G008)
                var allCards = hostPanel.GetVisualDescendants().OfType<KzCard>().ToList();
                Assert.True(allCards.Count >= 4);
                Assert.All(allCards, card => Assert.True(card.ClipToBounds));

                // FieldContactCardView: nút >= 48px + sinh đúng tel: & zalo.me
                Assert.Equal("tel:0909123456", contactCard.BuildTelUri());
                Assert.Equal("https://zalo.me/0909123456", contactCard.BuildZaloUri());
                var contactButtons = contactCard.GetVisualDescendants().OfType<KzButton>().ToList();
                Assert.Equal(2, contactButtons.Count);
                Assert.All(contactButtons, b => Assert.True(b.MinHeight >= 48));

                // FieldToolkitBarView: 4 nút >= 52px (Field Solar)
                var toolkitButtons = toolkitBar.GetVisualDescendants().OfType<KzButton>().ToList();
                Assert.Equal(4, toolkitButtons.Count);
                Assert.All(toolkitButtons, b => Assert.True(b.MinHeight >= 52));

                // DigitalSignaturePadView: ký vector & xuất PNG + băm SHA-256 hợp lệ
                sigPad.AddStroke(new[] { new Point(20, 40), new Point(120, 90), new Point(220, 60) });
                sigPad.AddStroke(new[] { new Point(80, 110), new Point(190, 120) });
                Assert.Equal(2, sigPad.StrokeCount);

                var exported = sigPad.ExportPngWithSha256();
                Assert.True(exported.PngBytes.Length > 100);
                // Magic bytes PNG: 89 50 4E 47
                Assert.Equal(0x89, exported.PngBytes[0]);
                Assert.Equal(0x50, exported.PngBytes[1]);
                Assert.Equal(0x4E, exported.PngBytes[2]);
                Assert.Equal(0x47, exported.PngBytes[3]);
                Assert.Equal(64, exported.Sha256Hex.Length);
                Assert.Equal(exported.Sha256Hex, sigPad.LastSha256Hex);
            }
            finally
            {
                fieldWin.Close();
            }
        }

        private sealed class DelegateMutationTransport : IOfflineMutationTransport
        {
            private readonly Func<OfflineMutationRecord, Task<(bool, int)>> _fn;
            public DelegateMutationTransport(Func<OfflineMutationRecord, Task<(bool, int)>> fn) => _fn = fn;
            public Task<(bool Success, int StatusCode)> SendMutationAsync(OfflineMutationRecord mutation, CancellationToken ct = default) => _fn(mutation);
        }

        private sealed class DelegateUploadExecutor : IPendingChunkUploadExecutor
        {
            private readonly Func<PendingChunkUploadRecord, Action<int>?, Task<bool>> _fn;
            public DelegateUploadExecutor(Func<PendingChunkUploadRecord, Action<int>?, Task<bool>> fn) => _fn = fn;
            public Task<bool> UploadPendingAsync(PendingChunkUploadRecord record, Action<int>? onProgressPercent = null, CancellationToken ct = default) => _fn(record, onProgressPercent);
        }

        private sealed class FakeChunkServerHandler : HttpMessageHandler
        {
            private readonly int _failOnPutChunkIndexOnce;
            private bool _hasFailedOnce;
            private readonly Dictionary<int, byte[]> _chunks = new();
            private string? _sessionId;
            private string? _idempotencyKey;
            private int _totalChunks;
            private bool _completed;

            public IReadOnlyCollection<int> ReceivedChunks => _chunks.Keys;
            public int TotalPutRequests { get; private set; }
            public int HeadRequestsCount { get; private set; }
            public int CompletedAttachmentsCount { get; private set; }

            public FakeChunkServerHandler(int failOnPutChunkIndexOnce)
            {
                _failOnPutChunkIndexOnce = failOnPutChunkIndexOnce;
            }

            protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
            {
                var path = request.RequestUri?.AbsolutePath ?? string.Empty;

                if (request.Method == HttpMethod.Post && path == "/api/uploads/sessions")
                {
                    var body = await request.Content!.ReadAsStringAsync(cancellationToken);
                    using var doc = JsonDocument.Parse(body);
                    var key = doc.RootElement.GetProperty("idempotencyKey").GetString()!;
                    var totalSize = doc.RootElement.GetProperty("totalSizeBytes").GetInt64();
                    var chunkSize = doc.RootElement.GetProperty("chunkSizeBytes").GetInt32();

                    if (_sessionId == null || _idempotencyKey != key)
                    {
                        _sessionId = "sess-chunk-001";
                        _idempotencyKey = key;
                        _totalChunks = Math.Max(1, (int)Math.Ceiling(totalSize / (double)chunkSize));
                    }

                    var respJson = JsonSerializer.Serialize(new
                    {
                        idempotentReplay = _completed,
                        session = new
                        {
                            id = _sessionId,
                            status = _completed ? "COMPLETED" : "UPLOADING",
                            receivedChunks = _chunks.Keys.OrderBy(x => x).ToArray(),
                            finalAttachmentId = _completed ? "att-001" : null
                        }
                    });
                    return new HttpResponseMessage(HttpStatusCode.OK)
                    {
                        Content = new StringContent(respJson, Encoding.UTF8, "application/json")
                    };
                }

                if (request.Method == HttpMethod.Head && path == $"/api/uploads/sessions/{_sessionId}")
                {
                    HeadRequestsCount++;
                    var res = new HttpResponseMessage(HttpStatusCode.OK);
                    res.Headers.TryAddWithoutValidation("X-Upload-Status", _completed ? "COMPLETED" : "UPLOADING");
                    res.Headers.TryAddWithoutValidation("X-Upload-Total-Chunks", _totalChunks.ToString());
                    res.Headers.TryAddWithoutValidation("X-Upload-Received-Chunks", string.Join(",", _chunks.Keys.OrderBy(x => x)));
                    return res;
                }

                if (request.Method == HttpMethod.Put && path == $"/api/uploads/sessions/{_sessionId}/chunk")
                {
                    TotalPutRequests++;
                    var query = request.RequestUri?.Query ?? string.Empty;
                    var idxStr = query.Split("chunkIndex=").Last();
                    var idx = int.Parse(idxStr);

                    if (!_hasFailedOnce && idx == _failOnPutChunkIndexOnce)
                    {
                        _hasFailedOnce = true;
                        throw new HttpRequestException("Simulated B3 tunnel network drop at 60%");
                    }

                    var bytes = await request.Content!.ReadAsByteArrayAsync(cancellationToken);
                    _chunks[idx] = bytes;

                    var respJson = JsonSerializer.Serialize(new
                    {
                        sessionId = _sessionId,
                        chunkIndex = idx,
                        receivedChunks = _chunks.Keys.OrderBy(x => x).ToArray()
                    });
                    return new HttpResponseMessage(HttpStatusCode.OK)
                    {
                        Content = new StringContent(respJson, Encoding.UTF8, "application/json")
                    };
                }

                if (request.Method == HttpMethod.Post && path == $"/api/uploads/sessions/{_sessionId}")
                {
                    var body = await request.Content!.ReadAsStringAsync(cancellationToken);
                    using var doc = JsonDocument.Parse(body);
                    var expectedSha = doc.RootElement.GetProperty("expectedSha256").GetString();

                    using var ms = new MemoryStream();
                    for (var i = 0; i < _totalChunks; i++)
                    {
                        await ms.WriteAsync(_chunks[i], cancellationToken);
                    }
                    var actualSha = Convert.ToHexString(SHA256.HashData(ms.ToArray())).ToLowerInvariant();
                    if (!string.Equals(expectedSha, actualSha, StringComparison.OrdinalIgnoreCase))
                    {
                        return new HttpResponseMessage(HttpStatusCode.UnprocessableEntity);
                    }

                    var replay = _completed;
                    if (!_completed)
                    {
                        _completed = true;
                        CompletedAttachmentsCount++;
                    }

                    var respJson = JsonSerializer.Serialize(new
                    {
                        idempotentReplay = replay,
                        sessionId = _sessionId,
                        status = "COMPLETED",
                        attachment = new { id = "att-001" }
                    });
                    return new HttpResponseMessage(HttpStatusCode.Created)
                    {
                        Content = new StringContent(respJson, Encoding.UTF8, "application/json")
                    };
                }

                return new HttpResponseMessage(HttpStatusCode.NotFound);
            }
        }
    }
}
