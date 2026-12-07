using System;
using System.Collections.ObjectModel;
using System.Diagnostics;
using System.Threading.Tasks;
using KztekWorkManagement.Mobile.Common;
using KztekWorkManagement.Mobile.Models;
using KztekWorkManagement.Mobile.Services;

namespace KztekWorkManagement.Mobile.ViewModels
{
    public class TaskDetailViewModel : ViewModelBase
    {
        private readonly ITaskService _taskService;
        private readonly Action _onBack;

        private TaskItem? _task;
        private string _newCommentText = string.Empty;
        private string _projectId = string.Empty;
        private string _actionNotice = string.Empty;

        public TaskItem? Task { get => _task; set => SetProperty(ref _task, value); }
        public string NewCommentText { get => _newCommentText; set => SetProperty(ref _newCommentText, value); }
        public string ActionNotice { get => _actionNotice; set => SetProperty(ref _actionNotice, value); }

        public bool HasContactPhone => !string.IsNullOrWhiteSpace(Task?.ContactPhone);

        public ObservableCollection<Subtask> Subtasks { get; } = new();
        public ObservableCollection<CommentItem> Comments { get; } = new();

        public RelayCommand BackCommand { get; }
        public RelayCommand AddCommentCommand { get; }
        public RelayCommand<string> UpdateStatusCommand { get; }
        public RelayCommand CallContactCommand { get; }
        public RelayCommand OpenZaloCommand { get; }

        public TaskDetailViewModel(ITaskService taskService, Action onBack)
        {
            _taskService = taskService;
            _onBack = onBack;

            BackCommand = new RelayCommand(() => _onBack());
            AddCommentCommand = new RelayCommand(async () => await ExecuteAddCommentAsync());
            UpdateStatusCommand = new RelayCommand<string>(async newStatus =>
            {
                if (Task != null && !string.IsNullOrEmpty(_projectId) && !string.IsNullOrEmpty(newStatus))
                {
                    var updated = await _taskService.UpdateTaskStatusAsync(_projectId, Task.Id, newStatus);
                    Task = updated ?? Task;
                    Task.Status = newStatus;
                    OnPropertyChanged(nameof(Task));
                }
            });
            CallContactCommand = new RelayCommand(() => LaunchContactUri("tel:"));
            OpenZaloCommand = new RelayCommand(() => LaunchContactUri("https://zalo.me/"));
        }

        private void LaunchContactUri(string prefix)
        {
            var phone = Task?.ContactPhone?.Trim();
            if (string.IsNullOrWhiteSpace(phone)) return;
            var clean = new string(Array.FindAll(phone.ToCharArray(), char.IsDigit));
            if (string.IsNullOrEmpty(clean)) return;

            var uri = $"{prefix}{clean}";
            ActionNotice = $"Đang mở {uri}";
            try
            {
                Process.Start(new ProcessStartInfo { FileName = uri, UseShellExecute = true });
            }
            catch
            {
                // Môi trường headless hoặc thiết bị không hỗ trợ handler
            }
        }

        public async Task LoadTaskAsync(string projectId, string taskId)
        {
            _projectId = projectId;
            IsBusy = true;
            ErrorMessage = null;
            try
            {
                var fullTask = await _taskService.GetTaskDetailAsync(projectId, taskId);
                if (fullTask != null)
                {
                    Task = fullTask;
                    OnPropertyChanged(nameof(HasContactPhone));

                    Subtasks.Clear();
                    if (fullTask.Subtasks != null)
                        foreach (var sub in fullTask.Subtasks) Subtasks.Add(sub);

                    Comments.Clear();
                    if (fullTask.Comments != null)
                        foreach (var c in fullTask.Comments) Comments.Add(c);
                }
            }
            catch (Exception ex)
            {
                ErrorMessage = $"Lỗi tải chi tiết task: {ex.Message}";
            }
            finally
            {
                IsBusy = false;
            }
        }

        private async Task ExecuteAddCommentAsync()
        {
            if (Task == null || string.IsNullOrWhiteSpace(NewCommentText)) return;
            IsBusy = true;
            try
            {
                var ok = await _taskService.AddCommentAsync(_projectId, Task.Id, NewCommentText.Trim());
                if (ok)
                {
                    NewCommentText = string.Empty;
                    await LoadTaskAsync(_projectId, Task.Id);
                }
            }
            catch (Exception ex)
            {
                ErrorMessage = $"Lỗi gửi bình luận: {ex.Message}";
            }
            finally
            {
                IsBusy = false;
            }
        }
    }
}
