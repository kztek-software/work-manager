using Avalonia.Controls;
using KztekWorkManagement.Mobile.ViewModels;

namespace KztekWorkManagement.Mobile.Views
{
    public partial class QrServerOnboardingView : UserControl
    {
        public QrServerOnboardingView()
        {
            InitializeComponent();
            DataContext ??= new QrServerOnboardingViewModel();
        }
    }
}
