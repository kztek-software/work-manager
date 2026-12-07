using Avalonia.Controls;
using Avalonia.Markup.Xaml;
using KztekWorkManagement.Mobile.Models;
using KztekWorkManagement.Mobile.ViewModels;

namespace KztekWorkManagement.Mobile.Views
{
    public partial class MyWorkView : UserControl
    {
        public MyWorkView()
        {
            AvaloniaXamlLoader.Load(this);
        }

        private void OnTaskSelectionChanged(object? sender, SelectionChangedEventArgs e)
        {
            if (e.AddedItems.Count > 0 && e.AddedItems[0] is TaskItem selected && DataContext is MyWorkViewModel vm)
            {
                vm.SelectTaskCommand.Execute(selected);
                if (sender is ListBox lb) lb.SelectedItem = null;
            }
        }
    }
}
