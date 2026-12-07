using Avalonia.Controls;
using KztekWorkManagement.Mobile.ViewModels;

namespace KztekWorkManagement.Mobile.Views
{
    public partial class AiVoiceSheetView : UserControl
    {
        public AiVoiceSheetView()
        {
            InitializeComponent();
            DataContext ??= new AiVoiceSheetViewModel();
        }
    }
}
