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
    public class KanbanBoardViewModel : ViewModelBase
    {
        private readonly ITaskService _taskService;
        private readonly IProjectService _projectService;
        private readonly Action<TaskItem> _openTaskDetail;
        private readonly Action _openCreateTask;

        private Project? _currentProject;
        private TaskItem? _selectedTask;
        private string _selectedStatusTab = "TODO";
        private string _selectedPriority = "ALL";
        private string _searchKeyword = string.Empty;

        public IReadOnlyList<KzPillOption> StatusTabOptions { get; } = new[]
        {
            new KzPillOption("TODO", "Cần làm"),
            new KzPillOption("IN_PROGRESS", "Đang làm"),
            new KzPillOption("IN_REVIEW", "Duyệt"),
            new KzPillOption("DONE", "Xong"),
            new KzPillOption("ALL", "Tất cả")
        };

        public Project? CurrentProject
        {
            get => _currentProject;
            set { if (SetProperty(ref _currentProject, value)) _ = LoadTasksAsync(); }
        }

        public TaskItem? SelectedTask { get => _selectedTask; set => SetProperty(ref _selectedTask, value); }

        public string SelectedStatusTab
        {
            get => _selectedStatusTab;
            set { if (SetProperty(ref _selectedStatusTab, value)) ApplyFilter(); }
        }

        public string SelectedPriority
        {
            get => _selectedPriority;
            set { if (SetProperty(ref _selectedPriority, value)) ApplyFilter(); }
        }

        public string SearchKeyword
        {
            get => _searchKeyword;
            set { if (SetProperty(ref _searchKeyword, value)) ApplyFilter(); }
        }

        public ObservableCollection<TaskItem> AllTasks { get; } = new();
        public ObservableCollection<TaskItem> DisplayedTasks { get; } = new();

        public RelayCommand RefreshCommand { get; }
        public RelayCommand CreateTaskCommand { get; }
        public RelayCommand<TaskItem> SelectTaskCommand { get; }
        public RelayCommand<string> SetStatusTabCommand { get; }
        public RelayCommand<TaskItem> AdvanceStatusCommand { get; }

        public KanbanBoardViewModel(
            ITaskService taskService,
            IProjectService projectService,
            Action<TaskItem> openTaskDetail,
            Action openCreateTask)
        {
            _taskService = taskService;
            _projectService = projectService;
            _openTaskDetail = openTaskDetail;
            _openCreateTask = openCreateTask;

            RefreshCommand = new RelayCommand(async () => await LoadTasksAsync());
            CreateTaskCommand = new RelayCommand(() => _openCreateTask());
            SelectTaskCommand = new RelayCommand<TaskItem>(t =>
            {
                if (t != null)
                {
                    SelectedTask = t;
                    _openTaskDetail(t);
                }
            });
            SetStatusTabCommand = new RelayCommand<string>(tab =>
            {
                if (!string.IsNullOrEmpty(tab)) SelectedStatusTab = tab;
            });
            AdvanceStatusCommand = new RelayCommand<TaskItem>(async t =>
            {
                if (t != null && CurrentProject != null)
                {
                    var nextStatus = t.Status switch
                    {
                        "BACKLOG" => "TODO",
                        "TODO" => "IN_PROGRESS",
                        "IN_PROGRESS" => "IN_REVIEW",
                        "IN_REVIEW" => "DONE",
                        _ => "DONE"
                    };
                    await _taskService.UpdateTaskStatusAsync(CurrentProject.Id, t.Id, nextStatus);
                    t.Status = nextStatus;
                    ApplyFilter();
                }
            });
        }

        public override async Task InitializeAsync()
        {
            if (CurrentProject == null)
            {
                var projects = await _projectService.GetProjectsAsync();
                if (projects.Count > 0)
                {
                    CurrentProject = projects[0];
                    return;
                }
            }
            await LoadTasksAsync();
        }

        public async Task LoadTasksAsync()
        {
            if (CurrentProject == null) return;
            IsBusy = true;
            ErrorMessage = null;
            try
            {
                var tasks = await _taskService.GetTasksAsync(CurrentProject.Id);
                AllTasks.Clear();
                foreach (var t in tasks) AllTasks.Add(t);
                ApplyFilter();
            }
            catch (Exception ex)
            {
                ErrorMessage = $"Lỗi tải danh sách công việc: {ex.Message}";
            }
            finally
            {
                IsBusy = false;
            }
        }

        public void ApplyFilter()
        {
            DisplayedTasks.Clear();
            var q = SearchKeyword.Trim().ToLowerInvariant();
            var matches = AllTasks.Where(t => !t.IsCancelled);

            if (SelectedStatusTab != "ALL")
                matches = matches.Where(t => t.Status.Equals(SelectedStatusTab, StringComparison.OrdinalIgnoreCase));

            if (SelectedPriority != "ALL")
                matches = matches.Where(t => t.Priority.Equals(SelectedPriority, StringComparison.OrdinalIgnoreCase));

            if (!string.IsNullOrEmpty(q))
                matches = matches.Where(t =>
                    t.Title.ToLowerInvariant().Contains(q) ||
                    t.Number.ToString().Contains(q) ||
                    (t.Assignee?.Name.ToLowerInvariant().Contains(q) ?? false));

            foreach (var t in matches) DisplayedTasks.Add(t);
        }
    }
}
