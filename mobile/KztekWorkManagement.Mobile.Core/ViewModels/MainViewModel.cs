using System;
using KztekWorkManagement.Mobile.Common;
using KztekWorkManagement.Mobile.Models;
using KztekWorkManagement.Mobile.Services;

namespace KztekWorkManagement.Mobile.ViewModels
{
    public class MainViewModel : ViewModelBase
    {
        private readonly IAuthService _authService;
        private readonly IApiService _apiService;
        private readonly IProjectService _projectService;
        private readonly ITaskService _taskService;
        private readonly ITicketService _ticketService;
        private readonly INotificationService _notificationService;

        private ViewModelBase _currentView;
        private string _activeTab = "MYWORK";
        private string _headerTitle = "KZTEK Work Management";
        private bool _isLoggedIn;

        public ViewModelBase CurrentView { get => _currentView; set => SetProperty(ref _currentView, value); }
        public string ActiveTab
        {
            get => _activeTab;
            set
            {
                if (SetProperty(ref _activeTab, value))
                {
                    OnPropertyChanged(nameof(IsMyWorkTab));
                    OnPropertyChanged(nameof(IsBoardTab));
                    OnPropertyChanged(nameof(IsTicketsTab));
                    OnPropertyChanged(nameof(IsNotificationsTab));
                    OnPropertyChanged(nameof(IsSettingsTab));
                }
            }
        }

        public bool IsMyWorkTab => string.Equals(ActiveTab, "MYWORK", StringComparison.OrdinalIgnoreCase) || string.Equals(ActiveTab, "DASHBOARD", StringComparison.OrdinalIgnoreCase);
        public bool IsBoardTab => string.Equals(ActiveTab, "BOARD", StringComparison.OrdinalIgnoreCase);
        public bool IsTicketsTab => string.Equals(ActiveTab, "TICKETS", StringComparison.OrdinalIgnoreCase);
        public bool IsNotificationsTab => string.Equals(ActiveTab, "NOTIFICATIONS", StringComparison.OrdinalIgnoreCase);
        public bool IsSettingsTab => string.Equals(ActiveTab, "SETTINGS", StringComparison.OrdinalIgnoreCase);

        public string HeaderTitle { get => _headerTitle; set => SetProperty(ref _headerTitle, value); }
        public bool IsLoggedIn { get => _isLoggedIn; set => SetProperty(ref _isLoggedIn, value); }

        public ISecureTokenStore TokenStore { get; }
        public IBiometricAuthService BiometricAuth { get; }

        public LoginViewModel LoginVM { get; }
        public DashboardViewModel DashboardVM { get; }
        public MyWorkViewModel MyWorkVM { get; }
        public KanbanBoardViewModel KanbanVM { get; }
        public TaskDetailViewModel TaskDetailVM { get; }
        public CreateTaskViewModel CreateTaskVM { get; }
        public TicketsViewModel TicketsVM { get; }
        public NotificationsViewModel NotificationsVM { get; }
        public SettingsViewModel SettingsVM { get; }

        public RelayCommand<string> NavigateTabCommand { get; }

        public MainViewModel()
        {
            TokenStore = new InMemorySecureTokenStore();
            BiometricAuth = new BiometricAuthService();

            _apiService = new ApiService();
            _authService = new AuthService(_apiService);
            _projectService = new ProjectService(_apiService);
            _taskService = new TaskService(_apiService);
            _ticketService = new TicketService(_apiService);
            _notificationService = new NotificationService(_apiService);

            LoginVM = new LoginViewModel(_authService, _apiService, OnLoginSuccess);
            DashboardVM = new DashboardViewModel(_projectService, _taskService, _authService, NavigateToTab, OpenTaskDetail);
            MyWorkVM = new MyWorkViewModel(_projectService, _taskService, _authService, OpenTaskDetail);
            KanbanVM = new KanbanBoardViewModel(_taskService, _projectService, OpenTaskDetail, OpenCreateTask);
            TaskDetailVM = new TaskDetailViewModel(_taskService, BackToKanban);
            CreateTaskVM = new CreateTaskViewModel(_taskService, OnTaskCreated, BackToKanban);
            TicketsVM = new TicketsViewModel(_ticketService);
            NotificationsVM = new NotificationsViewModel(_notificationService);
            SettingsVM = new SettingsViewModel(_authService, _apiService, OnLogout);

            _currentView = LoginVM;
            IsLoggedIn = false;

            NavigateTabCommand = new RelayCommand<string>(tab =>
            {
                if (!string.IsNullOrEmpty(tab)) NavigateToTab(tab);
            });
        }

        private void OnLoginSuccess()
        {
            IsLoggedIn = true;
            NavigateToTab("MYWORK");
            _ = NotificationsVM.InitializeAsync();
        }

        private void OnLogout()
        {
            IsLoggedIn = false;
            CurrentView = LoginVM;
            HeaderTitle = "KZTEK Work Management";
        }

        public void NavigateToTab(string tab)
        {
            ActiveTab = tab.ToUpperInvariant();
            switch (ActiveTab)
            {
                case "MYWORK":
                    HeaderTitle = "Việc của tôi";
                    CurrentView = MyWorkVM;
                    _ = MyWorkVM.InitializeAsync();
                    break;
                case "DASHBOARD":
                    HeaderTitle = "Tổng quan dự án";
                    CurrentView = DashboardVM;
                    _ = DashboardVM.InitializeAsync();
                    break;
                case "BOARD":
                    HeaderTitle = "Bảng việc Kanban";
                    CurrentView = KanbanVM;
                    _ = KanbanVM.InitializeAsync();
                    break;
                case "TICKETS":
                    HeaderTitle = "Phiếu báo lỗi CSKH";
                    CurrentView = TicketsVM;
                    _ = TicketsVM.InitializeAsync();
                    break;
                case "NOTIFICATIONS":
                    HeaderTitle = "Thông báo";
                    CurrentView = NotificationsVM;
                    _ = NotificationsVM.InitializeAsync();
                    break;
                case "SETTINGS":
                    HeaderTitle = "Tài khoản & Giao diện";
                    CurrentView = SettingsVM;
                    _ = SettingsVM.InitializeAsync();
                    break;
            }
        }

        private void OpenTaskDetail(TaskItem task)
        {
            HeaderTitle = $"Chi tiết {task.TaskCode}";
            CurrentView = TaskDetailVM;
            _ = TaskDetailVM.LoadTaskAsync(task.ProjectId, task.Id);
        }

        private void OpenCreateTask()
        {
            var projId = KanbanVM.CurrentProject?.Id ?? string.Empty;
            CreateTaskVM.SetProjectContext(projId);
            HeaderTitle = "Tạo công việc mới";
            CurrentView = CreateTaskVM;
        }

        private void OnTaskCreated() => NavigateToTab("BOARD");
        private void BackToKanban() => NavigateToTab("BOARD");
    }
}
