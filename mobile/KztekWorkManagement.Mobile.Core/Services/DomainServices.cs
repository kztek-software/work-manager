using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using KztekWorkManagement.Mobile.Models;

namespace KztekWorkManagement.Mobile.Services
{
    public interface IProjectService
    {
        Task<List<Project>> GetProjectsAsync();
        Task<Project?> CreateProjectAsync(string name, string key, string? description);
    }

    public class ProjectService : IProjectService
    {
        private readonly IApiService _apiService;

        public ProjectService(IApiService apiService)
        {
            _apiService = apiService;
        }

        public async Task<List<Project>> GetProjectsAsync()
        {
            var res = await _apiService.GetAsync<ProjectsResponse>("api/projects");
            return res?.Projects ?? new List<Project>();
        }

        public async Task<Project?> CreateProjectAsync(string name, string key, string? description)
        {
            var payload = new { name, key, description, status = "PLANNING" };
            var res = await _apiService.PostAsync<Dictionary<string, Project>>("api/projects", payload);
            if (res != null && res.TryGetValue("project", out var proj))
            {
                return proj;
            }
            return null;
        }
    }

    public interface ITaskService
    {
        Task<List<TaskItem>> GetTasksAsync(string projectId, string? status = null, string? priority = null);
        Task<TaskItem?> GetTaskDetailAsync(string projectId, string taskId);
        Task<TaskItem?> CreateTaskAsync(string projectId, string title, string? description, string type, string status, string priority, string? sprintId = null);
        Task<TaskItem?> UpdateTaskStatusAsync(string projectId, string taskId, string newStatus, string? cancelReason = null);
        Task<bool> AddCommentAsync(string projectId, string taskId, string commentBody);
    }

    public class TaskService : ITaskService
    {
        private readonly IApiService _apiService;

        public TaskService(IApiService apiService)
        {
            _apiService = apiService;
        }

        public async Task<List<TaskItem>> GetTasksAsync(string projectId, string? status = null, string? priority = null)
        {
            var safeProjectId = Uri.EscapeDataString(projectId);
            var query = $"api/projects/{safeProjectId}/tasks";
            var paramsList = new List<string>();
            if (!string.IsNullOrEmpty(status)) paramsList.Add($"status={Uri.EscapeDataString(status)}");
            if (!string.IsNullOrEmpty(priority)) paramsList.Add($"priority={Uri.EscapeDataString(priority)}");

            if (paramsList.Count > 0)
            {
                query += "?" + string.Join("&", paramsList);
            }

            var res = await _apiService.GetAsync<TasksResponse>(query);
            return res?.Tasks ?? new List<TaskItem>();
        }

        public async Task<TaskItem?> GetTaskDetailAsync(string projectId, string taskId)
        {
            var safeProjectId = Uri.EscapeDataString(projectId);
            var safeTaskId = Uri.EscapeDataString(taskId);
            var res = await _apiService.GetAsync<TaskSingleResponse>($"api/projects/{safeProjectId}/tasks/{safeTaskId}");
            return res?.Task;
        }

        public async Task<TaskItem?> CreateTaskAsync(string projectId, string title, string? description, string type, string status, string priority, string? sprintId = null)
        {
            var safeProjectId = Uri.EscapeDataString(projectId);
            var payload = new
            {
                title,
                description,
                type = string.IsNullOrEmpty(type) ? "TASK" : type,
                status = string.IsNullOrEmpty(status) ? "TODO" : status,
                priority = string.IsNullOrEmpty(priority) ? "MEDIUM" : priority,
                sprintId
            };

            var res = await _apiService.PostAsync<TaskSingleResponse>($"api/projects/{safeProjectId}/tasks", payload);
            return res?.Task;
        }

        public async Task<TaskItem?> UpdateTaskStatusAsync(string projectId, string taskId, string newStatus, string? cancelReason = null)
        {
            var safeProjectId = Uri.EscapeDataString(projectId);
            var safeTaskId = Uri.EscapeDataString(taskId);
            object payload = string.IsNullOrWhiteSpace(cancelReason)
                ? new { status = newStatus }
                : new { status = newStatus, cancelReason = cancelReason.Trim() };

            var res = await _apiService.PatchAsync<TaskSingleResponse>($"api/projects/{safeProjectId}/tasks/{safeTaskId}", payload);
            return res?.Task;
        }

        public async Task<bool> AddCommentAsync(string projectId, string taskId, string commentBody)
        {
            var safeProjectId = Uri.EscapeDataString(projectId);
            var safeTaskId = Uri.EscapeDataString(taskId);
            var payload = new { body = commentBody };
            var res = await _apiService.PostAsync<object>($"api/projects/{safeProjectId}/tasks/{safeTaskId}/comments", payload);
            return res != null;
        }
    }

    public interface ITicketService
    {
        Task<List<CustomerTicket>> GetTicketsAsync(string? status = null, string? priority = null, string? search = null);
        Task<CustomerTicket?> GetTicketAsync(string ticketIdOrCode);
        Task<bool> UpdateTicketStatusAsync(string ticketId, string newStatus, string? note = null);
    }

    public class TicketService : ITicketService
    {
        private readonly IApiService _apiService;

        public TicketService(IApiService apiService)
        {
            _apiService = apiService;
        }

        public async Task<List<CustomerTicket>> GetTicketsAsync(string? status = null, string? priority = null, string? search = null)
        {
            var query = "api/tickets";
            var pList = new List<string>();
            if (!string.IsNullOrEmpty(status) && status != "ALL") pList.Add($"status={Uri.EscapeDataString(status)}");
            if (!string.IsNullOrEmpty(priority) && priority != "ALL") pList.Add($"priority={Uri.EscapeDataString(priority)}");
            if (!string.IsNullOrEmpty(search)) pList.Add($"search={Uri.EscapeDataString(search)}");

            if (pList.Count > 0) query += "?" + string.Join("&", pList);

            var res = await _apiService.GetAsync<TicketsResponse>(query);
            return res?.Tickets ?? new List<CustomerTicket>();
        }

        public async Task<CustomerTicket?> GetTicketAsync(string ticketIdOrCode)
        {
            var safeId = Uri.EscapeDataString(ticketIdOrCode);
            var res = await _apiService.GetAsync<TicketSingleResponse>($"api/tickets/{safeId}");
            return res?.Ticket;
        }

        public async Task<bool> UpdateTicketStatusAsync(string ticketId, string newStatus, string? note = null)
        {
            var safeId = Uri.EscapeDataString(ticketId);
            var payload = new { status = newStatus, internalNotes = note };
            var res = await _apiService.PatchAsync<object>($"api/tickets/{safeId}", payload);
            return res != null;
        }
    }

    public interface INotificationService
    {
        Task<List<NotificationItem>> GetNotificationsAsync();
        Task<bool> MarkAsReadAsync(string notificationId);
        Task<NotificationPatchResponse?> MarkAsReadWithCountAsync(string notificationId);
    }

    public class NotificationService : INotificationService
    {
        private readonly IApiService _apiService;

        public NotificationService(IApiService apiService)
        {
            _apiService = apiService;
        }

        public async Task<List<NotificationItem>> GetNotificationsAsync()
        {
            var res = await _apiService.GetAsync<NotificationsResponse>("api/notifications");
            return res?.Notifications ?? new List<NotificationItem>();
        }

        public async Task<NotificationPatchResponse?> MarkAsReadWithCountAsync(string notificationId)
        {
            var safeId = Uri.EscapeDataString(notificationId);
            return await _apiService.PatchAsync<NotificationPatchResponse>($"api/notifications/{safeId}", new { read = true });
        }

        public async Task<bool> MarkAsReadAsync(string notificationId)
        {
            var res = await MarkAsReadWithCountAsync(notificationId);
            return res?.Ok ?? false;
        }
    }
}
