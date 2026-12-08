using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using Avalonia.Controls;
using Avalonia.Headless.XUnit;
using Avalonia.VisualTree;
using KztekComponentAvalonia.Controls;
using KztekWorkManagement.Mobile.Models;
using KztekWorkManagement.Mobile.Services;
using KztekWorkManagement.Mobile.ViewModels;
using KztekWorkManagement.Mobile.Views;
using Xunit;

namespace KztekWorkManagement.Mobile.HeadlessTests
{
    public class MobileWave1HeadlessTests
    {
        private static readonly string[] ForbiddenEmojis = { "📊", "📋", "🎫", "🔔", "⚙️", "🔍" };

        [AvaloniaFact]
        public void MainView_PinsTopBarOutsideScrollViewer_AndBottomNavHas5VectorPathIconsZeroEmoji()
        {
            var vm = new MainViewModel { IsLoggedIn = true };
            var mainView = new MainView { DataContext = vm };
            var window = new Window { Width = 412, Height = 860, Content = mainView };
            window.Show();

            try
            {
                var topBar = mainView.FindControl<KzMobileTopBarView>("PART_TopBar");
                var bottomNav = mainView.FindControl<KzBottomTabNavView>("PART_BottomNav");

                Assert.NotNull(topBar);
                Assert.NotNull(bottomNav);

                // GOTCHAS G012: KzMobileTopBarView nằm ở Grid.Row=0 BÊN NGOÀI mọi ScrollViewer
                Assert.Equal(0, Grid.GetRow(topBar!));
                Assert.DoesNotContain(topBar.GetVisualAncestors(), a => a is ScrollViewer);

                // KzBottomTabNavView nằm ở Grid.Row=3 với đúng 5 PathIcon vector và 0 Emoji
                Assert.Equal(3, Grid.GetRow(bottomNav!));
                var navIcons = bottomNav.GetVisualDescendants().OfType<PathIcon>().ToList();
                Assert.Equal(5, navIcons.Count);

                var allNavTexts = bottomNav.GetVisualDescendants().OfType<TextBlock>()
                    .Concat(topBar.GetVisualDescendants().OfType<TextBlock>())
                    .Select(tb => tb.Text ?? string.Empty)
                    .ToList();

                foreach (var text in allNavTexts)
                {
                    foreach (var emoji in ForbiddenEmojis)
                    {
                        Assert.DoesNotContain(emoji, text);
                    }
                }
            }
            finally
            {
                window.Close();
            }
        }

        [AvaloniaFact]
        public void KzRichMarkdownViewer_StripsAllRawHtmlTags()
        {
            var viewer = new KzRichMarkdownViewer
            {
                ContentText = "<p>Kiểm tra <strong>cổng barie</strong> làn xe ra</p><script>alert(1)</script><div>Chi tiết <em>kỹ thuật</em></div>"
            };
            var window = new Window { Width = 400, Height = 300, Content = viewer };
            window.Show();

            try
            {
                Assert.Contains("Kiểm tra", viewer.RenderedPlainText);
                Assert.Contains("cổng barie", viewer.RenderedPlainText);
                Assert.DoesNotContain("<p>", viewer.RenderedPlainText, StringComparison.OrdinalIgnoreCase);
                Assert.DoesNotContain("<strong>", viewer.RenderedPlainText, StringComparison.OrdinalIgnoreCase);
                Assert.DoesNotContain("<script>", viewer.RenderedPlainText, StringComparison.OrdinalIgnoreCase);
                Assert.DoesNotContain("<div>", viewer.RenderedPlainText, StringComparison.OrdinalIgnoreCase);
            }
            finally
            {
                window.Close();
            }
        }

        [AvaloniaFact]
        public void CreateTaskView_UsesKzSegmentedPillsAndBottomSheetPicker_ZeroRawEnumTextBoxes()
        {
            var api = new ApiService();
            var taskService = new TaskService(api);
            var vm = new CreateTaskViewModel(taskService, () => { }, () => { });
            var view = new CreateTaskView { DataContext = vm };
            var window = new Window { Width = 412, Height = 860, Content = view };
            window.Show();

            try
            {
                // Chỉ còn đúng 2 ô TextBox (Tiêu đề & Mô tả), KHÔNG còn TextBox nhập enum thô Priority/Type
                var textBoxes = view.GetVisualDescendants().OfType<TextBox>().ToList();
                Assert.Equal(2, textBoxes.Count);
                Assert.All(textBoxes, tb =>
                {
                    Assert.DoesNotContain("LOW / MEDIUM", tb.Watermark ?? string.Empty, StringComparison.OrdinalIgnoreCase);
                    Assert.DoesNotContain("TASK / BUG", tb.Watermark ?? string.Empty, StringComparison.OrdinalIgnoreCase);
                });

                var pills = view.GetVisualDescendants().OfType<KzSegmentedPills>().ToList();
                var pickers = view.GetVisualDescendants().OfType<KzBottomSheetPicker>().ToList();
                Assert.Equal(2, pills.Count);
                Assert.Equal(2, pickers.Count);

                // Header bar ngoài ScrollViewer (G012)
                var header = view.GetVisualDescendants().OfType<KzHeaderBar>().FirstOrDefault();
                Assert.NotNull(header);
                Assert.DoesNotContain(header!.GetVisualAncestors(), a => a is ScrollViewer);
            }
            finally
            {
                window.Close();
            }
        }

        [AvaloniaFact]
        public void MyWorkView_And_AtomicViews_UseKztekComponentAvaloniaControls()
        {
            var api = new ApiService();
            var myWorkVm = new MyWorkViewModel(new ProjectService(api), new TaskService(api), new AuthService(api), _ => { });
            myWorkVm.AllMyTasks.Add(new TaskItem { Id = "t1", Number = 12, Title = "Kiểm tra camera biển số", Status = "IN_PROGRESS", Priority = "HIGH" });
            myWorkVm.ApplyFilter();

            var view = new MyWorkView { DataContext = myWorkVm };
            var window = new Window { Width = 412, Height = 860, Content = view };
            window.Show();

            try
            {
                Assert.NotEmpty(view.GetVisualDescendants().OfType<KzSearchBox>());
                Assert.NotEmpty(view.GetVisualDescendants().OfType<KzSegmentedPills>());
                Assert.NotEmpty(view.GetVisualDescendants().OfType<TaskCardItemView>());
                Assert.NotEmpty(view.GetVisualDescendants().OfType<KzCard>());
                Assert.NotEmpty(view.GetVisualDescendants().OfType<KzBadge>());
            }
            finally
            {
                window.Close();
            }
        }

        [Fact]
        public void TaskItem_DeserializesOpenApi31WbsAndSyncFields()
        {
            const string json = """
            {
              "id": "task-wbs-01",
              "projectId": "proj-1",
              "number": 42,
              "title": "Đồng bộ WBS OpenAPI 3.1",
              "status": "IN_PROGRESS",
              "priority": "URGENT",
              "hierarchyLevel": 2,
              "hierarchyPath": "epic_1.story_42",
              "progressPercent": 65,
              "version": 4,
              "isBlocked": true,
              "contactName": "Anh Nam",
              "contactPhone": "0909123456"
            }
            """;

            var item = JsonSerializer.Deserialize<TaskItem>(json);
            Assert.NotNull(item);
            Assert.Equal(2, item!.HierarchyLevel);
            Assert.Equal("epic_1.story_42", item.HierarchyPath);
            Assert.Equal(65, item.ProgressPercent);
            Assert.Equal(4, item.Version);
            Assert.True(item.IsBlocked);
            Assert.Equal("Anh Nam", item.ContactName);
            Assert.Equal("0909123456", item.ContactPhone);
        }

        [Fact]
        public async Task SecureTokenStore_And_BiometricAuthService_BehaveSafely()
        {
            ISecureTokenStore store = new InMemorySecureTokenStore();
            await store.SaveTokenAsync("access_token", "jwt-sample-token");
            Assert.Equal("jwt-sample-token", await store.GetTokenAsync("access_token"));

            await store.RemoveTokenAsync("access_token");
            Assert.Null(await store.GetTokenAsync("access_token"));

            IBiometricAuthService bio = new BiometricAuthService(simulatedAvailable: true);
            Assert.True(await bio.IsAvailableAsync());
            Assert.True(await bio.AuthenticateAsync("Xác thực đăng nhập KZTEK"));
        }
    }
}
