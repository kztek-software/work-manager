using System;
using Avalonia.Controls;
using Avalonia.Interactivity;

namespace KztekWorkManagement.Mobile.Views
{
    /// <summary>
    /// Thanh công cụ nhanh ngoài hiện trường chuẩn Field Solar >= 52px (A4-UI-03 / Rule R9 + G008).
    /// </summary>
    public partial class FieldToolkitBarView : UserControl
    {
        public event EventHandler? QrScanRequested;
        public event EventHandler? WatermarkCameraRequested;
        public event EventHandler? SignaturePadRequested;
        public event EventHandler? SolarModeToggleRequested;

        public FieldToolkitBarView()
        {
            InitializeComponent();
        }

        private void OnQrClicked(object? sender, RoutedEventArgs e) => QrScanRequested?.Invoke(this, EventArgs.Empty);
        private void OnCameraClicked(object? sender, RoutedEventArgs e) => WatermarkCameraRequested?.Invoke(this, EventArgs.Empty);
        private void OnSignatureClicked(object? sender, RoutedEventArgs e) => SignaturePadRequested?.Invoke(this, EventArgs.Empty);
        private void OnSolarToggleClicked(object? sender, RoutedEventArgs e) => SolarModeToggleRequested?.Invoke(this, EventArgs.Empty);
    }
}
