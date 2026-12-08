using System;
using System.Collections.ObjectModel;
using System.Linq;
using System.Threading.Tasks;
using KztekWorkManagement.Mobile.Common;
using KztekWorkManagement.Mobile.Models;
using KztekWorkManagement.Mobile.Services;

namespace KztekWorkManagement.Mobile.ViewModels
{
    public class NotificationsViewModel : ViewModelBase
    {
        private readonly INotificationService _notificationService;
        private NotificationItem? _selectedNotification;
        private int _unreadCount;

        public NotificationItem? SelectedNotification { get => _selectedNotification; set => SetProperty(ref _selectedNotification, value); }
        public int UnreadCount { get => _unreadCount; set => SetProperty(ref _unreadCount, value); }

        public ObservableCollection<NotificationItem> Notifications { get; } = new();

        public RelayCommand RefreshCommand { get; }
        public RelayCommand<NotificationItem> MarkAsReadCommand { get; }

        public NotificationsViewModel(INotificationService notificationService)
        {
            _notificationService = notificationService;
            RefreshCommand = new RelayCommand(async () => await LoadNotificationsAsync());
            MarkAsReadCommand = new RelayCommand<NotificationItem>(async n => await MarkItemAsReadAsync(n));
        }

        public async Task MarkItemAsReadAsync(NotificationItem? item)
        {
            if (item == null) return;
            SelectedNotification = item;
            if (item.Read) return;

            try
            {
                var result = await _notificationService.MarkAsReadWithCountAsync(item.Id);
                if (result == null || result.Ok)
                {
                    item.Read = true;
                    UnreadCount = result?.UnreadCount ?? Math.Max(0, UnreadCount - 1);
                    OnPropertyChanged(nameof(Notifications));
                }
            }
            catch (Exception ex)
            {
                ErrorMessage = $"Không thể cập nhật thông báo: {ex.Message}";
            }
        }

        public override async Task InitializeAsync() => await LoadNotificationsAsync();

        public async Task LoadNotificationsAsync()
        {
            IsBusy = true;
            ErrorMessage = null;
            try
            {
                var list = await _notificationService.GetNotificationsAsync();
                Notifications.Clear();
                UnreadCount = list.Count(n => !n.Read);
                foreach (var n in list) Notifications.Add(n);
            }
            catch (Exception ex)
            {
                ErrorMessage = $"Lỗi tải thông báo: {ex.Message}";
            }
            finally
            {
                IsBusy = false;
            }
        }
    }
}
