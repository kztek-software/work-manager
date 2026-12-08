using Avalonia.Controls;
using Avalonia.Input;
using Avalonia.Interactivity;
using KztekWorkManagement.Mobile.Common;
using KztekWorkManagement.Mobile.Models;
using KztekWorkManagement.Mobile.ViewModels;

namespace KztekWorkManagement.Mobile.Views
{
    public partial class ProjectsView : UserControl
    {
        public ProjectsView()
        {
            InitializeComponent();
        }

        public void OnProjectsListBoxDoubleTapped(object? sender, TappedEventArgs e)
        {
            if (ListBoxItemResolver.IsInteractiveChildTap(e))
            {
                return;
            }

            var listBox = this.FindControl<ListBox>("PART_ProjectsListBox") ?? sender as ListBox;
            var project = ListBoxItemResolver.ResolveItem<Project>(sender, e, listBox);
            if (project != null && DataContext is ProjectsViewModel vm)
            {
                e.Handled = true;
                vm.SelectProjectCommand.Execute(project);
            }
        }

        public void OnProjectsListBoxKeyDown(object? sender, KeyEventArgs e)
        {
            if (e.Key != Key.Enter)
            {
                return;
            }

            var listBox = this.FindControl<ListBox>("PART_ProjectsListBox") ?? sender as ListBox;
            var project = ListBoxItemResolver.ResolveItem<Project>(sender, e, listBox);
            if (project != null && DataContext is ProjectsViewModel vm)
            {
                e.Handled = true;
                vm.SelectProjectCommand.Execute(project);
            }
        }
    }
}
