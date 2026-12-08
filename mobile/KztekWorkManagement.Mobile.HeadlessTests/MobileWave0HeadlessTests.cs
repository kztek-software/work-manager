using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Headless.XUnit;
using Avalonia.Input;
using Avalonia.Markup.Xaml;
using Avalonia.Media;
using Avalonia.Styling;
using Avalonia.VisualTree;
using KztekWorkManagement.Mobile.Models;
using KztekWorkManagement.Mobile.Services;
using KztekWorkManagement.Mobile.ViewModels;
using KztekWorkManagement.Mobile.Views;
using Xunit;

namespace KztekWorkManagement.Mobile.HeadlessTests
{
    public class MobileWave0HeadlessTests
    {
        private sealed class StubHttpMessageHandler : HttpMessageHandler
        {
            private readonly Func<HttpRequestMessage, string?, HttpResponseMessage> _responder;
            public List<(HttpMethod Method, string Url, string? AuthScheme, string? Body)> CapturedRequests { get; } = new();

            public StubHttpMessageHandler(Func<HttpRequestMessage, string?, HttpResponseMessage> responder)
            {
                _responder = responder;
            }

            protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
            {
                string? body = request.Content != null
                    ? await request.Content.ReadAsStringAsync(cancellationToken)
                    : null;

                CapturedRequests.Add((
                    request.Method,
                    request.RequestUri?.ToString() ?? string.Empty,
                    request.Headers.Authorization?.Scheme,
                    body));

                return _responder(request, body);
            }
        }

        [AvaloniaFact]
        public void LoginView_And_LoginViewModel_ContainZeroHardcodedCredentials()
        {
            var apiService = new ApiService();
            var authService = new AuthService(apiService);
            var loginVm = new LoginViewModel(authService, apiService, () => { });

            Assert.Equal(string.Empty, loginVm.Email);
            Assert.Equal(string.Empty, loginVm.Password);

            var loginView = new LoginView { DataContext = loginVm };
            var window = new Window
            {
                Width = 412,
                Height = 860,
                Content = loginView
            };

            window.Show();

            try
            {
                var allTextBlocks = loginView.GetVisualDescendants().OfType<TextBlock>().ToList();
                var allTextBoxes = loginView.GetVisualDescendants().OfType<TextBox>().ToList();

                Assert.NotEmpty(allTextBlocks);
                Assert.Equal(3, allTextBoxes.Count);

                foreach (var tb in allTextBlocks)
                {
                    var text = tb.Text ?? string.Empty;
                    Assert.DoesNotContain("Kztek@2026", text, StringComparison.OrdinalIgnoreCase);
                    Assert.DoesNotContain("admin@kztek.net", text, StringComparison.OrdinalIgnoreCase);
                    Assert.DoesNotContain("Mật khẩu:", text, StringComparison.OrdinalIgnoreCase);
                }

                foreach (var box in allTextBoxes)
                {
                    var watermark = box.Watermark ?? string.Empty;
                    Assert.DoesNotContain("Kztek@2026", watermark, StringComparison.OrdinalIgnoreCase);
                    Assert.DoesNotContain("admin@kztek.net", watermark, StringComparison.OrdinalIgnoreCase);
                }

                var emailBox = loginView.FindControl<TextBox>("PART_EmailInput");
                var passwordBox = loginView.FindControl<TextBox>("PART_PasswordInput");
                Assert.NotNull(emailBox);
                Assert.NotNull(passwordBox);
                Assert.True(string.IsNullOrEmpty(emailBox!.Text));
                Assert.True(string.IsNullOrEmpty(passwordBox!.Text));
            }
            finally
            {
                window.Close();
            }
        }

        [AvaloniaFact]
        public void BrandTokens_ProvideCompleteLightAndDarkDynamicResources_WithWcagAccent()
        {
            var dict = (ResourceDictionary)AvaloniaXamlLoader.Load(
                new Uri("avares://KztekWorkManagement.Mobile.Core/Styles/BrandTokens.axaml"));

            string[] requiredThemeKeys =
            {
                "KzPrimary",
                "KzPrimaryDark",
                "KzPrimaryLight",
                "KzAccent",
                "KzAccentHover",
                "KzAccentLight",
                "KzOnAccentForeground",
                "KzBackground",
                "KzCardBackground",
                "KzSubtleSurface",
                "KzSurfaceHover",
                "KzInputBackground",
                "KzNavBackground",
                "KzBorder",
                "KzBorderFocus",
                "KzTextPrimary",
                "KzTextSecondary",
                "KzTextMuted",
                "KzTextOnPrimary",
                "KzDanger",
                "KzDangerBackground",
                "KzDangerBorder",
                "KzDangerForeground",
                "KzSuccessForeground",
                "KzKpiTodoBackground",
                "KzKpiProgressBackground",
                "KzKpiDoneBackground",
                "KzKpiUrgentBackground"
            };

            foreach (var key in requiredThemeKeys)
            {
                Assert.True(dict.TryGetResource(key, ThemeVariant.Light, out var lightVal) && lightVal is ISolidColorBrush,
                    $"Missing Light brush token: {key}");
                Assert.True(dict.TryGetResource(key, ThemeVariant.Dark, out var darkVal) && darkVal is ISolidColorBrush,
                    $"Missing Dark brush token: {key}");
            }

            // Kiểm chứng màu nhấn chuẩn WCAG 2.1 AA (#D94814) và chuyển đổi nền Light (#F8FAFC) <-> Obsidian Dark (#090B10)
            dict.TryGetResource("KzAccent", ThemeVariant.Light, out var accentObj);
            var accentBrush = Assert.IsAssignableFrom<ISolidColorBrush>(accentObj);
            Assert.Equal(Color.Parse("#D94814"), accentBrush.Color);

            dict.TryGetResource("KzBackground", ThemeVariant.Light, out var lightBgObj);
            dict.TryGetResource("KzBackground", ThemeVariant.Dark, out var darkBgObj);
            Assert.Equal(Color.Parse("#F8FAFC"), Assert.IsAssignableFrom<ISolidColorBrush>(lightBgObj).Color);
            Assert.Equal(Color.Parse("#090B10"), Assert.IsAssignableFrom<ISolidColorBrush>(darkBgObj).Color);
        }

        [Fact]
        public async Task TaskItem_And_DomainServices_MatchWave0ServerContracts()
        {
            const string taskDetailJson = """
            {
              "task": {
                "id": "task-wave0-01",
                "projectId": "proj-kztek",
                "number": 108,
                "title": "Đồng bộ cổng barie làn xe ra",
                "description": "Kiểm tra vòng từ và đèn cảnh báo",
                "type": "BUG",
                "status": "CANCELLED",
                "priority": "URGENT",
                "contactName": "Anh Hùng Ban QLTN",
                "contactPhone": "0912345678",
                "startedAt": "2026-12-03T08:30:00Z",
                "cancelledAt": "2026-12-04T10:15:00Z",
                "cancelReason": "Khách hàng đã thay mới bộ dò vòng từ phần cứng",
                "subtasks": [
                  { "id": "sub-1", "taskId": "task-wave0-01", "title": "Đo điện trở vòng từ", "done": true }
                ],
                "comments": [
                  {
                    "id": "cmt-1",
                    "taskId": "task-wave0-01",
                    "authorId": "u-1",
                    "body": "Đã xác nhận biên bản hiện trường",
                    "createdAt": "2026-12-04T09:00:00Z"
                  }
                ]
              }
            }
            """;

            var handler = new StubHttpMessageHandler((req, _) =>
            {
                var path = req.RequestUri?.AbsolutePath ?? string.Empty;
                if (req.Method == HttpMethod.Get && path == "/api/projects/proj-kztek/tasks/task-wave0-01")
                {
                    return new HttpResponseMessage(HttpStatusCode.OK)
                    {
                        Content = new StringContent(taskDetailJson, Encoding.UTF8, "application/json")
                    };
                }

                if (req.Method == HttpMethod.Patch && path == "/api/notifications/notif-88")
                {
                    return new HttpResponseMessage(HttpStatusCode.OK)
                    {
                        Content = new StringContent("""{"ok":true,"unreadCount":2}""", Encoding.UTF8, "application/json")
                    };
                }

                return new HttpResponseMessage(HttpStatusCode.NotFound);
            });

            var api = new ApiService(new HttpClient(handler))
            {
                BaseUrl = "http://localhost:3000",
                AuthToken = "jwt-test-token"
            };

            var taskService = new TaskService(api);
            var task = await taskService.GetTaskDetailAsync("proj-kztek", "task-wave0-01");

            Assert.NotNull(task);
            Assert.Equal("task-wave0-01", task!.Id);
            Assert.True(task.IsCancelled);
            Assert.NotNull(task.StartedAt);
            Assert.NotNull(task.CancelledAt);
            Assert.Equal("Khách hàng đã thay mới bộ dò vòng từ phần cứng", task.CancelReason);
            Assert.Equal("Anh Hùng Ban QLTN", task.ContactName);
            Assert.Equal("0912345678", task.ContactPhone);
            Assert.Equal("Anh Hùng Ban QLTN (0912345678)", task.ContactDisplay);
            Assert.Single(task.Subtasks!);
            Assert.Single(task.Comments!);

            var notificationService = new NotificationService(api);
            var notificationsVm = new NotificationsViewModel(notificationService)
            {
                UnreadCount = 5
            };
            var notifItem = new NotificationItem
            {
                Id = "notif-88",
                Title = "Giao việc mới",
                Message = "Bạn vừa được giao #108",
                Read = false
            };
            notificationsVm.Notifications.Add(notifItem);

            await notificationsVm.MarkItemAsReadAsync(notifItem);

            Assert.True(notifItem.Read);
            Assert.Equal(2, notificationsVm.UnreadCount);
            Assert.Equal(2, handler.CapturedRequests.Count);
            Assert.Equal("Bearer", handler.CapturedRequests[0].AuthScheme);
            Assert.Contains("\"read\":true", handler.CapturedRequests[1].Body);
        }

        [AvaloniaFact]
        public void KanbanBoard_Tickets_Notifications_ListBoxSelection_AreG018Safe()
        {
            var handler = new StubHttpMessageHandler((_, _) => new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent("""{"ok":true,"unreadCount":0}""", Encoding.UTF8, "application/json")
            });
            var api = new ApiService(new HttpClient(handler));
            var taskService = new TaskService(api);
            var projectService = new ProjectService(api);

            TaskItem? openedTask = null;
            var kanbanVm = new KanbanBoardViewModel(
                taskService,
                projectService,
                t => openedTask = t,
                () => { });

            for (int i = 1; i <= 30; i++)
            {
                kanbanVm.AllTasks.Add(new TaskItem
                {
                    Id = $"task-{i}",
                    ProjectId = "proj-1",
                    Number = i,
                    Title = $"Công việc kiểm thử #{i}",
                    Status = "TODO",
                    Priority = i % 2 == 0 ? "HIGH" : "MEDIUM"
                });
            }
            kanbanVm.ApplyFilter();

            var kanbanView = new KanbanBoardView { DataContext = kanbanVm };
            var window = new Window
            {
                Width = 412,
                Height = 860,
                Content = kanbanView
            };
            window.Show();

            try
            {
                var listBox = kanbanView.FindControl<ListBox>("PART_TasksListBox");
                Assert.NotNull(listBox);
                Assert.Equal(30, kanbanVm.DisplayedTasks.Count);

                // Kịch bản GOTCHAS G018 #1: Nhấn đúp khi chưa chọn phần tử nào và sender là chính ListBox (DataContext = KanbanBoardViewModel)
                var pointer = new Pointer(1, PointerType.Touch, true);
                var props = new PointerPointProperties(RawInputModifiers.None, PointerUpdateKind.LeftButtonReleased);
                var lastPointerArgs = new PointerReleasedEventArgs(listBox!, pointer, window, default, 0, props, KeyModifiers.None, MouseButton.Left);

                var emptyTapEvent = new TappedEventArgs(InputElement.DoubleTappedEvent, lastPointerArgs) { Source = listBox };
                var exWhenEmpty = Record.Exception(() => kanbanView.OnTasksListBoxDoubleTapped(listBox, emptyTapEvent));
                Assert.Null(exWhenEmpty);
                Assert.Null(openedTask);

                // Kịch bản GOTCHAS G018 #2: Chọn phần tử thứ 5 và gọi DoubleTapped trực tiếp trên ListBox (sender.DataContext KHÔNG phải TaskItem)
                var targetTask = kanbanVm.DisplayedTasks[4];
                listBox!.SelectedItem = targetTask;
                var selectTapEvent = new TappedEventArgs(InputElement.DoubleTappedEvent, lastPointerArgs) { Source = listBox };
                var exWhenSelected = Record.Exception(() => kanbanView.OnTasksListBoxDoubleTapped(listBox, selectTapEvent));
                Assert.Null(exWhenSelected);
                Assert.Same(targetTask, openedTask);

                // Kịch bản GOTCHAS G018 #3: Nhấn phím Enter trên ListBox
                openedTask = null;
                var enterKeyEvent = new KeyEventArgs
                {
                    RoutedEvent = InputElement.KeyDownEvent,
                    Key = Key.Enter,
                    Source = listBox
                };
                kanbanView.OnTasksListBoxKeyDown(listBox, enterKeyEvent);
                Assert.Same(targetTask, openedTask);

                // Kịch bản GOTCHAS G018 #4: TicketsView & NotificationsView không ném lỗi khi sender là ListBox hoặc null DataContext
                var ticketsVm = new TicketsViewModel(new TicketService(api));
                var sampleTicket = new CustomerTicket { Id = "tk-1", TrackingCode = "TK-20261204-ABCD", Title = "Lỗi đầu đọc thẻ", Status = "OPEN" };
                ticketsVm.Tickets.Add(sampleTicket);
                var ticketsView = new TicketsView { DataContext = ticketsVm };
                window.Content = ticketsView;
                window.UpdateLayout();

                var ticketsListBox = ticketsView.FindControl<ListBox>("PART_TicketsListBox");
                Assert.NotNull(ticketsListBox);
                ticketsListBox!.SelectedItem = sampleTicket;
                var ticketTapEvent = new TappedEventArgs(InputElement.DoubleTappedEvent, lastPointerArgs) { Source = ticketsListBox };
                var exTicketTap = Record.Exception(() => ticketsView.OnTicketsListBoxDoubleTapped(ticketsListBox, ticketTapEvent));
                Assert.Null(exTicketTap);
                Assert.Same(sampleTicket, ticketsVm.SelectedTicket);

                var notifVm = new NotificationsViewModel(new NotificationService(api)) { UnreadCount = 1 };
                var sampleNotif = new NotificationItem { Id = "n-1", Title = "Nhắc việc", Message = "Kiểm tra tiến độ", Read = false };
                notifVm.Notifications.Add(sampleNotif);
                var notifView = new NotificationsView { DataContext = notifVm };
                window.Content = notifView;
                window.UpdateLayout();

                var notifListBox = notifView.FindControl<ListBox>("PART_NotificationsListBox");
                Assert.NotNull(notifListBox);
                notifListBox!.SelectedItem = sampleNotif;
                var notifTapEvent = new TappedEventArgs(InputElement.TappedEvent, lastPointerArgs) { Source = notifListBox };
                var exNotifTap = Record.Exception(() => notifView.OnNotificationsListBoxTapped(notifListBox, notifTapEvent));
                Assert.Null(exNotifTap);
            }
            finally
            {
                window.Close();
            }
        }

        [AvaloniaFact]
        public void TaskDetailView_And_CreateTaskView_PinHeaderOutsideScrollViewer_PerGotchasG012()
        {
            var api = new ApiService();
            var taskService = new TaskService(api);

            var detailVm = new TaskDetailViewModel(taskService, () => { });
            var detailView = new TaskDetailView { DataContext = detailVm };

            var createVm = new CreateTaskViewModel(taskService, () => { }, () => { });
            var createView = new CreateTaskView { DataContext = createVm };

            var window = new Window { Width = 412, Height = 860, Content = detailView };
            window.Show();

            try
            {
                var detailBackBtn = detailView.GetVisualDescendants().OfType<Button>().FirstOrDefault();
                Assert.NotNull(detailBackBtn);
                Assert.Null(detailBackBtn!.FindAncestorOfType<ScrollViewer>());

                window.Content = createView;
                window.UpdateLayout();

                var createCancelBtn = createView.GetVisualDescendants().OfType<Button>().FirstOrDefault();
                Assert.NotNull(createCancelBtn);
                Assert.Null(createCancelBtn!.FindAncestorOfType<ScrollViewer>());
            }
            finally
            {
                window.Close();
            }
        }
    }
}
