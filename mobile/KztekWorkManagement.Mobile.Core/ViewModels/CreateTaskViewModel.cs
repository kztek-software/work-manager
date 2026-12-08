using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using KztekComponentAvalonia.Controls;
using KztekWorkManagement.Mobile.Common;
using KztekWorkManagement.Mobile.Services;

namespace KztekWorkManagement.Mobile.ViewModels
{
    public class CreateTaskViewModel : ViewModelBase
    {
        private readonly ITaskService _taskService;
        private readonly Action _onSuccess;
        private readonly Action _onCancel;

        private string _projectId = string.Empty;
        private string _assigneeId = string.Empty;
        private string _title = string.Empty;
        private string _description = string.Empty;
        private string _priority = "MEDIUM";
        private string _type = "TASK";

        public IReadOnlyList<KzPillOption> PriorityOptions { get; } = new[]
        {
            new KzPillOption("LOW", "Thấp"),
            new KzPillOption("MEDIUM", "Trung bình"),
            new KzPillOption("HIGH", "Cao"),
            new KzPillOption("URGENT", "Khẩn cấp")
        };

        public IReadOnlyList<KzPillOption> TypeOptions { get; } = new[]
        {
            new KzPillOption("TASK", "Công việc"),
            new KzPillOption("BUG", "Lỗi (Bug)"),
            new KzPillOption("STORY", "Story"),
            new KzPillOption("EPIC", "Epic")
        };

        public IReadOnlyList<KzPickerItem> ProjectOptions { get; set; } = new[]
        {
            new KzPickerItem("default", "Dự án mặc định")
        };

        public IReadOnlyList<KzPickerItem> AssigneeOptions { get; set; } = new[]
        {
            new KzPickerItem("", "Chưa chỉ định")
        };

        public string SelectedProjectId { get => _projectId; set => SetProperty(ref _projectId, value); }
        public string SelectedAssigneeId { get => _assigneeId; set => SetProperty(ref _assigneeId, value); }
        public string Title { get => _title; set => SetProperty(ref _title, value); }
        public string Description { get => _description; set => SetProperty(ref _description, value); }
        public string Priority { get => _priority; set => SetProperty(ref _priority, value); }
        public string Type { get => _type; set => SetProperty(ref _type, value); }

        public RelayCommand SubmitCommand { get; }
        public RelayCommand CancelCommand { get; }

        public CreateTaskViewModel(ITaskService taskService, Action onSuccess, Action onCancel)
        {
            _taskService = taskService;
            _onSuccess = onSuccess;
            _onCancel = onCancel;

            SubmitCommand = new RelayCommand(async () => await ExecuteSubmitAsync());
            CancelCommand = new RelayCommand(() => _onCancel());
        }

        public void SetProjectContext(string projectId)
        {
            SelectedProjectId = projectId;
            Title = string.Empty;
            Description = string.Empty;
            Priority = "MEDIUM";
            Type = "TASK";
            ErrorMessage = null;
        }

        private async Task ExecuteSubmitAsync()
        {
            if (string.IsNullOrWhiteSpace(Title))
            {
                ErrorMessage = "Vui lòng nhập tiêu đề công việc.";
                return;
            }

            IsBusy = true;
            ErrorMessage = null;
            try
            {
                var created = await _taskService.CreateTaskAsync(
                    _projectId,
                    Title.Trim(),
                    string.IsNullOrWhiteSpace(Description) ? null : Description.Trim(),
                    Type,
                    "TODO",
                    Priority);

                if (created != null) _onSuccess();
                else ErrorMessage = "Không thể tạo công việc, vui lòng thử lại.";
            }
            catch (Exception ex)
            {
                ErrorMessage = $"Lỗi tạo công việc: {ex.Message}";
            }
            finally
            {
                IsBusy = false;
            }
        }
    }
}
