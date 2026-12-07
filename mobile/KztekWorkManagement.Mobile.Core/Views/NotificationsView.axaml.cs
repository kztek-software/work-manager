using Avalonia.Controls;
using Avalonia.Input;
using Avalonia.Interactivity;
using KztekWorkManagement.Mobile.Common;
using KztekWorkManagement.Mobile.Models;
using KztekWorkManagement.Mobile.ViewModels;

namespace KztekWorkManagement.Mobile.Views
{
    public partial class NotificationsView : UserControl
    {
        public NotificationsView()
        {
            InitializeComponent();
        }

        public void OnNotificationsListBoxTapped(object? sender, TappedEventArgs e)
        {
            if (ListBoxItemResolver.IsInteractiveChildTap(e))
            {
                return;
            }

            var listBox = this.FindControl<ListBox>("PART_NotificationsListBox") ?? sender as ListBox;
            var notification = ListBoxItemResolver.ResolveItem<NotificationItem>(sender, e, listBox);
            if (notification != null && DataContext is NotificationsViewModel vm)
            {
                _ = vm.MarkItemAsReadAsync(notification);
            }
        }

        public void OnNotificationsListBoxDoubleTapped(object? sender, TappedEventArgs e)
        {
            if (ListBoxItemResolver.IsInteractiveChildTap(e))
            {
                return;
            }

            var listBox = this.FindControl<ListBox>("PART_NotificationsListBox") ?? sender as ListBox;
            var notification = ListBoxItemResolver.ResolveItem<NotificationItem>(sender, e, listBox);
            if (notification != null && DataContext is NotificationsViewModel vm)
            {
                e.Handled = true;
                _ = vm.MarkItemAsReadAsync(notification);
            }
        }

        public void OnNotificationsListBoxKeyDown(object? sender, KeyEventArgs e)
        {
            if (e.Key != Key.Enter)
            {
                return;
            }

            var listBox = this.FindControl<ListBox>("PART_NotificationsListBox") ?? sender as ListBox;
            var notification = ListBoxItemResolver.ResolveItem<NotificationItem>(sender, e, listBox);
            if (notification != null && DataContext is NotificationsViewModel vm)
            {
                e.Handled = true;
                _ = vm.MarkItemAsReadAsync(notification);
            }
        }
    }
}
