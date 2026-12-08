using System;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Avalonia.Controls;
using Avalonia.Headless.XUnit;
using Avalonia.Input;
using Avalonia.Layout;
using Avalonia.VisualTree;
using KztekComponentAvalonia.Controls;
using KztekWorkManagement.Mobile.Services;
using KztekWorkManagement.Mobile.Storage;
using KztekWorkManagement.Mobile.Styles;
using KztekWorkManagement.Mobile.ViewModels;
using KztekWorkManagement.Mobile.Views;
using Xunit;

namespace KztekWorkManagement.Mobile.HeadlessTests
{
    public class MobileWave3HeadlessTests
    {
        [Fact]
        public async Task RemoteWipeService_OnHttp401_PreservesOfflineMutationQueueAndLocalCache()
        {
            var tempDir = Path.Combine(Path.GetTempPath(), $"kztek-wipe401-{Guid.NewGuid():N}");
            var photoDir = Path.Combine(tempDir, "photos");
            Directory.CreateDirectory(photoDir);
            var dbPath = Path.Combine(tempDir, "offline.db");
            var photoPath = Path.Combine(photoDir, "field-gps-01.jpg");
            await File.WriteAllBytesAsync(photoPath, new byte[] { 0xFF, 0xD8, 0xFF, 0xE0 });

            try
            {
                using var store = new LocalSqliteStore(dbPath);
                await store.InitializeAsync();
                await store.EnqueueMutationAsync("idem-401-1", "Task", "t-1", "PATCH", "/api/tasks/t-1", "{\"status\":\"DONE\"}");

                var tokenStore = new InMemorySecureTokenStore();
                await tokenStore.SaveTokenAsync("auth_access_token", "expired-jwt");
                await tokenStore.SaveTokenAsync("user_profile", "{\"email\":\"ky.su@kztek.net\"}");

                var wipeService = new RemoteWipeService(tokenStore, dbPath, photoDir, store);
                var wipedEventFired = false;
                wipeService.RemoteWiped += _ => wipedEventFired = true;

                // Kịch bản EC-11: Đổi mật khẩu -> HTTP 401 -> GIỮ NGUYÊN OfflineMutationQueue
                var result = await wipeService.HandleAuthFailureAsync(401, "TOKEN_EXPIRED");

                Assert.Equal(RemoteWipeOutcome.KeepOfflineQueueForReLogin, result.Outcome);
                Assert.True(result.OfflineQueuePreserved);
                Assert.False(wipedEventFired);
                Assert.Equal(0, result.DeletedDatabaseFiles);
                Assert.Equal(0, result.DeletedPhotoFiles);
                Assert.True(File.Exists(dbPath));
                Assert.True(File.Exists(photoPath));

                var pending = await store.GetPendingMutationsAsync();
                Assert.Single(pending);
                Assert.Equal("idem-401-1", pending[0].IdempotencyKey);
                Assert.Null(await tokenStore.GetTokenAsync("auth_access_token"));
                Assert.NotNull(await tokenStore.GetTokenAsync("user_profile"));
            }
            finally
            {
                try { Directory.Delete(tempDir, recursive: true); } catch { /* ignore */ }
            }
        }

        [Fact]
        public async Task RemoteWipeService_OnHttp403AccountDeactivated_Wipes100PercentSqliteWalPhotoCacheAndTokens()
        {
            var tempDir = Path.Combine(Path.GetTempPath(), $"kztek-wipe403-{Guid.NewGuid():N}");
            var photoDir = Path.Combine(tempDir, "photos");
            var subPhotoDir = Path.Combine(photoDir, "gps");
            Directory.CreateDirectory(subPhotoDir);
            var dbPath = Path.Combine(tempDir, "offline-wal.db");
            var photo1 = Path.Combine(photoDir, "evidence-1.jpg");
            var photo2 = Path.Combine(subPhotoDir, "signature-1.png");
            await File.WriteAllBytesAsync(photo1, new byte[] { 1, 2, 3, 4 });
            await File.WriteAllBytesAsync(photo2, new byte[] { 5, 6, 7, 8 });

            try
            {
                var store = new LocalSqliteStore(dbPath);
                await store.InitializeAsync();
                await store.EnqueueMutationAsync("idem-403-1", "Task", "t-9", "PATCH", "/api/tasks/t-9", "{\"status\":\"IN_PROGRESS\"}");

                var tokenStore = new InMemorySecureTokenStore();
                await tokenStore.SaveTokenAsync("auth_access_token", "revoked-jwt");
                await tokenStore.SaveTokenAsync("auth_refresh_token", "revoked-refresh");
                await tokenStore.SaveTokenAsync("user_profile", "{\"email\":\"nghi.viec@kztek.net\"}");

                var wipeService = new RemoteWipeService(tokenStore, dbPath, photoDir, store);
                RemoteWipeResult? firedResult = null;
                wipeService.RemoteWiped += r => firedResult = r;

                // Kịch bản EC-11: HTTP 403 ACCOUNT_DEACTIVATED -> XÓA SẠCH 100%
                var body = JsonSerializer.Serialize(new
                {
                    error = "Tài khoản đã bị vô hiệu hóa",
                    code = "ACCOUNT_DEACTIVATED",
                    remoteWipe = true
                });
                var result = await wipeService.HandleAuthFailureAsync(403, "ACCOUNT_DEACTIVATED", body);

                Assert.Equal(RemoteWipeOutcome.WipedAllLocalData, result.Outcome);
                Assert.False(result.OfflineQueuePreserved);
                Assert.True(result.TokensCleared);
                Assert.True(result.DeletedDatabaseFiles >= 1);
                Assert.Equal(2, result.DeletedPhotoFiles);
                Assert.NotNull(firedResult);

                // Xác nhận 100% tệp SQLite + WAL + SHM + ảnh đệm đã bị xóa khỏi đĩa
                Assert.False(File.Exists(dbPath));
                Assert.False(File.Exists(dbPath + "-wal"));
                Assert.False(File.Exists(dbPath + "-shm"));
                Assert.Empty(Directory.GetFiles(photoDir, "*", SearchOption.AllDirectories));

                // Xác nhận 100% token trong Secure Storage đã bị xóa
                Assert.Null(await tokenStore.GetTokenAsync("auth_access_token"));
                Assert.Null(await tokenStore.GetTokenAsync("auth_refresh_token"));
                Assert.Null(await tokenStore.GetTokenAsync("user_profile"));
            }
            finally
            {
                try { Directory.Delete(tempDir, recursive: true); } catch { /* ignore */ }
            }
        }

        [Fact]
        public async Task VoiceToTaskService_ParsesVietnameseVoiceCommands_ViaApiAndOfflineFallback()
        {
            // 1. Offline Vietnamese heuristic fallback (không cần mạng)
            var offlineService = new VoiceToTaskService();
            Assert.Equal(10, offlineService.MaxDurationSeconds);

            var samples = offlineService.GenerateWaveformSamples(5, 16);
            Assert.Equal(16, samples.Count);
            Assert.All(samples, s => Assert.InRange(s, 0.15, 1.0));

            var localResult = await offlineService.AnalyzeVoiceAsync(
                "Khẩn cấp sửa lỗi barie hầm B3 gọi anh Hùng 0909123456 trước ngày mai");
            Assert.True(localResult.PreviewOnly);
            Assert.True(localResult.FallbackUsed);
            Assert.Equal("URGENT", localResult.TaskDraft.Priority);
            Assert.Equal("BUG", localResult.TaskDraft.Type);
            Assert.Equal("0909123456", localResult.TaskDraft.ContactPhone);
            Assert.NotNull(localResult.TaskDraft.DueDateHint);
            Assert.NotEmpty(localResult.TaskDraft.Subtasks);

            // 2. Gọi /api/ai/voice-to-task qua HttpClient giả lập
            var apiHandler = new DelegateHttpHandler((req, _) =>
            {
                Assert.Equal("/api/ai/voice-to-task", req.RequestUri?.AbsolutePath);
                var json = JsonSerializer.Serialize(new
                {
                    previewOnly = true,
                    transcript = "Kiểm tra đầu đọc thẻ cổng A",
                    taskDraft = new
                    {
                        title = "Kiểm tra đầu đọc thẻ cổng A",
                        description = "Kiểm tra nguồn và dây RS485 đầu đọc thẻ cổng A",
                        priority = "HIGH",
                        type = "TASK",
                        contactName = "Anh Nam",
                        contactPhone = "0912345678",
                        dueDateHint = "2026-12-08",
                        subtasks = new[] { "Đo nguồn 12V", "Kiểm tra cáp RS485" }
                    },
                    provider = "ollama-local",
                    fallbackUsed = false
                });
                return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)
                {
                    Content = new StringContent(json, Encoding.UTF8, "application/json")
                });
            });

            using var http = new HttpClient(apiHandler) { BaseAddress = new Uri("http://192.168.1.50:3000") };
            var apiService = new VoiceToTaskService(http, () => "jwt-test");
            var vm = new AiVoiceSheetViewModel(apiService)
            {
                Transcript = "Kiểm tra đầu đọc thẻ cổng A"
            };

            // Kiểm tra đồng hồ 10s tự dừng ở giây thứ 10
            vm.ToggleRecording();
            Assert.True(vm.IsRecording);
            for (var i = 0; i < 10; i++) vm.TickRecordingSecond();
            Assert.False(vm.IsRecording);
            Assert.Equal(10, vm.ElapsedSeconds);

            var apiResult = await vm.AnalyzeAsync("proj-1");
            Assert.NotNull(apiResult);
            Assert.True(vm.HasPreview);
            Assert.Equal("Kiểm tra đầu đọc thẻ cổng A", vm.DraftTitle);
            Assert.Equal("HIGH", vm.DraftPriority);
            Assert.Equal("ollama-local", vm.ProviderBadge);

            VoiceTaskDraft? confirmed = null;
            vm.TaskConfirmed += d => confirmed = d;
            vm.ConfirmDraft();
            Assert.NotNull(confirmed);
            Assert.Equal("Kiểm tra đầu đọc thẻ cổng A", confirmed!.Title);
        }

        [Fact]
        public async Task QrServerOnboarding_ParsesUriAndJsonPayload_AndVerifiesHealthWithin2Seconds()
        {
            var handler = new DelegateHttpHandler((req, _) =>
            {
                if (req.RequestUri?.AbsolutePath == "/api/health")
                {
                    return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)
                    {
                        Content = new StringContent("{\"status\":\"ok\"}", Encoding.UTF8, "application/json")
                    });
                }
                return Task.FromResult(new HttpResponseMessage(HttpStatusCode.NotFound));
            });

            using var http = new HttpClient(handler);
            var service = new QrServerOnboardingService(http);

            // 1. URI chuẩn từ Web /mobile QR Hub
            var uriCfg = service.ParseOnboardingPayload("kztek-work://onboard?server=http%3A%2F%2F192.168.1.50%3A3000&name=KZTEK%20LAN");
            Assert.True(uriCfg.IsValid);
            Assert.Equal("http://192.168.1.50:3000", uriCfg.ServerUrl);
            Assert.Equal("KZTEK LAN", uriCfg.OrganizationName);

            // 2. JSON payload tương thích
            var jsonCfg = service.ParseOnboardingPayload("{\"type\":\"kztek-onboard\",\"serverUrl\":\"https://work.kztek.net/\",\"orgName\":\"KZTEK Cloud\"}");
            Assert.True(jsonCfg.IsValid);
            Assert.Equal("https://work.kztek.net", jsonCfg.ServerUrl);
            Assert.Equal("KZTEK Cloud", jsonCfg.OrganizationName);

            // 3. Chặn giao thức không an toàn
            var unsafeCfg = service.ParseOnboardingPayload("kztek-work://onboard?server=javascript:alert(1)");
            Assert.False(unsafeCfg.IsValid);

            // 4. ViewModel tự điền ServerUrl + kiểm tra /api/health < 2000ms
            var vm = new QrServerOnboardingViewModel(service);
            var healthy = await vm.ApplyQrPayloadAndCheckAsync("kztek-work://onboard?server=http%3A%2F%2F192.168.1.50%3A3000&name=KZTEK%20LAN");
            Assert.True(healthy);
            Assert.True(vm.IsHealthy);
            Assert.True(vm.LastLatencyMs < QrServerOnboardingService.HealthTimeoutMs);
            Assert.Equal("http://192.168.1.50:3000", vm.ServerUrl);
        }

        [AvaloniaFact]
        public void Wave3Views_ComplyWithRuleR9_R14_HotKeys_G008_AndFieldSolarTheme()
        {
            var portfolioVm = new MobilePortfolioViewModel();
            var portfolioView = new MobilePortfolioView { DataContext = portfolioVm };
            var voiceView = new AiVoiceSheetView { DataContext = new AiVoiceSheetViewModel() };
            var qrView = new QrServerOnboardingView { DataContext = new QrServerOnboardingViewModel() };

            var host = new StackPanel { Spacing = 12 };
            host.Children.Add(portfolioView);
            host.Children.Add(voiceView);
            host.Children.Add(qrView);

            var win = new Window
            {
                Width = 960,
                Height = 900,
                RequestedThemeVariant = FieldThemeVariants.FieldSolar,
                Content = new ScrollViewer { Content = host }
            };
            win.Show();

            try
            {
                // 1. Mọi KzCard trong 3 màn hình Wave 3 đều bật ClipToBounds=True (GOTCHA G008)
                var cards = host.GetVisualDescendants().OfType<KzCard>().ToList();
                Assert.True(cards.Count >= 6);
                Assert.All(cards, c => Assert.True(c.ClipToBounds));

                // 2. Mọi KzButton tuân thủ Rule R14 căn giữa dọc & ngang
                var buttons = host.GetVisualDescendants().OfType<KzButton>().ToList();
                Assert.True(buttons.Count >= 10);
                Assert.All(buttons, b =>
                {
                    Assert.Equal(VerticalAlignment.Center, b.VerticalContentAlignment);
                    Assert.Equal(HorizontalAlignment.Center, b.HorizontalContentAlignment);
                });

                // 3. MobilePortfolioView gắn đủ 4 HotKey chuẩn Rule R14 trên Mobile.Windows: Ctrl+F, Ctrl+N, F5, Escape
                var focusBtn = portfolioView.FindControl<KzButton>("PART_FocusSearchHotkeyBtn");
                var createBtn = portfolioView.FindControl<KzButton>("PART_QuickCreateButton");
                var refreshBtn = portfolioView.FindControl<KzButton>("PART_RefreshButton");
                var resetBtn = portfolioView.FindControl<KzButton>("PART_ResetFilterButton");

                Assert.NotNull(focusBtn?.HotKey);
                Assert.Equal(new KeyGesture(Key.F, KeyModifiers.Control), focusBtn!.HotKey);

                Assert.NotNull(createBtn?.HotKey);
                Assert.Equal(new KeyGesture(Key.N, KeyModifiers.Control), createBtn!.HotKey);

                Assert.NotNull(refreshBtn?.HotKey);
                Assert.Equal(new KeyGesture(Key.F5), refreshBtn!.HotKey);

                Assert.NotNull(resetBtn?.HotKey);
                Assert.Equal(new KeyGesture(Key.Escape), resetBtn!.HotKey);

                // 4. Lọc danh mục theo sức khỏe GREEN / AMBER / RED
                Assert.Equal(3, portfolioVm.FilteredProjects.Count);
                portfolioVm.FilterHealthCommand.Execute("RED");
                Assert.Single(portfolioVm.FilteredProjects);
                Assert.Equal("CAM-AI", portfolioVm.FilteredProjects[0].Key);

                portfolioVm.ResetFilterCommand.Execute(null);
                Assert.Equal(3, portfolioVm.FilteredProjects.Count);
            }
            finally
            {
                win.Close();
            }
        }

        private sealed class DelegateHttpHandler : HttpMessageHandler
        {
            private readonly Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> _fn;
            public DelegateHttpHandler(Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> fn) => _fn = fn;
            protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
                => _fn(request, cancellationToken);
        }
    }
}
