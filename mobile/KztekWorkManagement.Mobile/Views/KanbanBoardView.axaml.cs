using Avalonia.Controls;
using Avalonia.Input;
using Avalonia.Interactivity;
using KztekWorkManagement.Mobile.Common;
using KztekWorkManagement.Mobile.Models;
using KztekWorkManagement.Mobile.ViewModels;

namespace KztekWorkManagement.Mobile.Views
{
    public partial class KanbanBoardView : UserControl
    {
        public KanbanBoardView()
        {
            InitializeComponent();
        }

        public void OnTasksListBoxDoubleTapped(object? sender, TappedEventArgs e)
        {
            if (ListBoxItemResolver.IsInteractiveChildTap(e))
            {
                return;
            }

            var listBox = this.FindControl<ListBox>("PART_TasksListBox") ?? sender as ListBox;
            var task = ListBoxItemResolver.ResolveItem<TaskItem>(sender, e, listBox);
            if (task != null && DataContext is KanbanBoardViewModel vm)
            {
                e.Handled = true;
                vm.SelectTaskCommand.Execute(task);
            }
        }

        public void OnTasksListBoxKeyDown(object? sender, KeyEventArgs e)
        {
            if (e.Key != Key.Enter)
            {
                return;
            }

            var listBox = this.FindControl<ListBox>("PART_TasksListBox") ?? sender as ListBox;
            var task = ListBoxItemResolver.ResolveItem<TaskItem>(sender, e, listBox);
            if (task != null && DataContext is KanbanBoardViewModel vm)
            {
                e.Handled = true;
                vm.SelectTaskCommand.Execute(task);
            }
        }
    }
}
