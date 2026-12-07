using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.Linq;
using System.Threading.Tasks;
using KztekComponentAvalonia.Controls;
using KztekWorkManagement.Mobile.Common;
using KztekWorkManagement.Mobile.Models;
using KztekWorkManagement.Mobile.Services;

namespace KztekWorkManagement.Mobile.ViewModels
{
    /// <summary>
    /// ViewModel cho màn hình Việc Của Tôi (MyWorkView) đa dự án.
    /// </summary>
    public class MyWorkViewModel : ViewModelBase
    {
        private readonly IProjectService _projectService;
        private readonly ITaskService _taskService;
        private readonly IAuthService _authService;
        private readonly Action<TaskItem> _openTaskDetail;

        private string _selectedStatus = "ALL";
        private string _searchKeyword = string.Empty;
        private int _totalActive;
        private int _inProgressCount;
        private int _urgentCount;

        public IReadOnlyList<KzPillOption> StatusFilterOptions { get; } = new[]
        {
            new KzPillOption("ALL", "Tất cả"),
            new KzPillOption("TODO", "Cần làm"),
            new KzPillOption("IN_PROGRESS", "Đang làm"),
            new KzPillOption("IN_REVIEW", "Chờ duyệt"),
            new KzPillOption("DONE", "Hoàn thành")
        };

        public string SelectedStatus
        {
            get => _selectedStatus;
            set { if (SetProperty(ref _selectedStatus, value)) ApplyFilter(); }
        }

        public string SearchKeyword
        {
            get => _searchKeyword;
            set { if (SetProperty(ref _searchKeyword, value)) ApplyFilter(); }
        }

        public int TotalActive { get => _totalActive; set => SetProperty(ref _totalActive, value); }
        public int InProgressCount { get => _inProgressCount; set => SetProperty(ref _inProgressCount, value); }
        public int UrgentCount { get => _urgentCount; set => SetProperty(ref _urgentCount, value); }

        public ObservableCollection<TaskItem> AllMyTasks { get; } = new();
        public ObservableCollection<TaskItem> FilteredTasks { get; } = new();

        public RelayCommand RefreshCommand { get; }
        public RelayCommand<TaskItem> SelectTaskCommand { get; }

        public MyWorkViewModel(
            IProjectService projectService,
            ITaskService taskService,
            IAuthService authService,
            Action<TaskItem> openTaskDetail)
        {
            _projectService = projectService;
            _taskService = taskService;
            _authService = authService;
            _openTaskDetail = openTaskDetail;

            RefreshCommand = new RelayCommand(async () => await LoadMyWorkAsync());
            SelectTaskCommand = new RelayCommand<TaskItem>(t => { if (t != null) _openTaskDetail(t); });
        }

        public override async Task InitializeAsync() => await LoadMyWorkAsync();

        public async Task LoadMyWorkAsync()
        {
            IsBusy = true;
            ErrorMessage = null;
            try
            {
                var projects = await _projectService.GetProjectsAsync();
                var userId = _authService.CurrentUser?.Id;
                AllMyTasks.Clear();

                foreach (var proj in projects)
                {
                    var tasks = await _taskService.GetTasksAsync(proj.Id);
                    foreach (var t in tasks.Where(x => !x.IsCancelled && (string.IsNullOrEmpty(userId) || x.AssigneeId == userId)))
                    {
                        AllMyTasks.Add(t);
                    }
                }

                TotalActive = AllMyTasks.Count(t => t.Status != "DONE");
                InProgressCount = AllMyTasks.Count(t => t.Status == "IN_PROGRESS" || t.Status == "IN_REVIEW");
                UrgentCount = AllMyTasks.Count(t => (t.Priority == "URGENT" || t.Priority == "HIGH") && t.Status != "DONE");
                ApplyFilter();
            }
            catch (Exception ex)
            {
                ErrorMessage = $"Lỗi tải danh sách Việc của tôi: {ex.Message}";
            }
            finally
            {
                IsBusy = false;
            }
        }

        public void ApplyFilter()
        {
            FilteredTasks.Clear();
            var q = SearchKeyword.Trim().ToLowerInvariant();
            IEnumerable<TaskItem> query = AllMyTasks.Where(t => !t.IsCancelled);

            if (!string.Equals(SelectedStatus, "ALL", StringComparison.OrdinalIgnoreCase))
                query = query.Where(t => string.Equals(t.Status, SelectedStatus, StringComparison.OrdinalIgnoreCase));

            if (!string.IsNullOrEmpty(q))
                query = query.Where(t => t.Title.ToLowerInvariant().Contains(q) || t.Number.ToString().Contains(q));

            foreach (var item in query) FilteredTasks.Add(item);
        }
    }
}
