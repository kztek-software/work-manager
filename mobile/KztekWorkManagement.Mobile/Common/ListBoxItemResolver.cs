using Avalonia;
using Avalonia.Controls;
using Avalonia.Interactivity;
using Avalonia.VisualTree;

namespace KztekWorkManagement.Mobile.Common
{
    /// <summary>
    /// Trích xuất phần tử dữ liệu an toàn cho các sự kiện Tapped / DoubleTapped / KeyDown trên ListBox
    /// theo chuẩn GOTCHAS G018: TUYỆT ĐỐI KHÔNG đọc ((Control)sender).DataContext khi sender là ListBox
    /// (vốn giữ ViewModel của màn hình cha hoặc null).
    /// </summary>
    public static class ListBoxItemResolver
    {
        public static bool IsInteractiveChildTap(RoutedEventArgs? e)
        {
            if (e?.Source is not Visual sourceVisual)
            {
                return false;
            }

            return sourceVisual is Button || sourceVisual.FindAncestorOfType<Button>() != null;
        }

        public static TItem? ResolveItem<TItem>(object? sender, RoutedEventArgs? e, ListBox? fallbackListBox = null)
            where TItem : class
        {
            // 1. Trích xuất trực tiếp từ e.Source (nhấn vào TextBlock / Border / Badge trong DataTemplate)
            if (e?.Source is StyledElement sourceElement && sourceElement.DataContext is TItem fromSource)
            {
                return fromSource;
            }

            // 2. Đi ngược cây Visual lên ListBoxItem bao ngoài
            if (e?.Source is Visual sourceVisual)
            {
                var container = sourceVisual.FindAncestorOfType<ListBoxItem>();
                if (container?.DataContext is TItem fromContainer)
                {
                    return fromContainer;
                }
            }

            // 3. Nếu sender là phần tử con bên trong ItemTemplate (KHÔNG phải chính ListBox), kiểm tra DataContext của nó
            if (sender is Control senderControl && senderControl is not ListBox && senderControl.DataContext is TItem fromTemplateSender)
            {
                return fromTemplateSender;
            }

            // 4. Fallback về SelectedItem của ListBox
            var listBox = fallbackListBox ?? sender as ListBox;
            return listBox?.SelectedItem as TItem;
        }
    }
}
