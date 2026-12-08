using Avalonia.Controls;
using Avalonia.Interactivity;
using KztekComponentAvalonia.Controls;
using KztekWorkManagement.Mobile.ViewModels;

namespace KztekWorkManagement.Mobile.Views
{
    public partial class MobilePortfolioView : UserControl
    {
        public MobilePortfolioView()
        {
            InitializeComponent();
            DataContext ??= new MobilePortfolioViewModel();
        }

        private void OnFocusSearchClicked(object? sender, RoutedEventArgs e)
        {
            var searchBox = this.FindControl<KzSearchBox>("PART_SearchBox");
            searchBox?.Focus();
            if (DataContext is MobilePortfolioViewModel vm)
            {
                vm.FocusSearchCommand.Execute(null);
            }
        }
    }
}
