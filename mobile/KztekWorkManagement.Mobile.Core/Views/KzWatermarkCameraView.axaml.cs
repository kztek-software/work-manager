using System;
using System.Globalization;
using Avalonia.Controls;
using Avalonia.Interactivity;
using KztekComponentAvalonia.Controls;
using KztekWorkManagement.Mobile.Services;

namespace KztekWorkManagement.Mobile.Views
{
    /// <summary>
    /// Control chụp ảnh hiện trường có khắc chìm GPS &amp; cảnh báo lệch giờ TickCount64 (A4-UI-03 / Rule R9 + G008 + G009).
    /// </summary>
    public partial class KzWatermarkCameraView : UserControl
    {
        public event EventHandler? CaptureRequested;

        public WatermarkResult? LastResult { get; private set; }

        public KzWatermarkCameraView()
        {
            InitializeComponent();
        }

        public void ApplyWatermarkResult(WatermarkResult result, double latitude, double longitude, double accuracyMeters)
        {
            LastResult = result;
            var gpsBlock = this.FindControl<TextBlock>("PART_GpsCoordsText");
            var previewBlock = this.FindControl<TextBlock>("PART_WatermarkPreviewText");
            var clockBadge = this.FindControl<KzBadge>("PART_ClockBadge");

            if (gpsBlock != null)
            {
                gpsBlock.Text = string.Format(
                    CultureInfo.InvariantCulture,
                    "GPS {0:F5}, {1:F5} (±{2:F0}m)",
                    latitude, longitude, accuracyMeters);
            }
            if (previewBlock != null)
            {
                previewBlock.Text = result.ClockTampered && !string.IsNullOrWhiteSpace(result.TamperWarning)
                    ? $"{result.WatermarkLine}\n{result.TamperWarning}"
                    : result.WatermarkLine;
            }
            if (clockBadge != null)
            {
                clockBadge.Text = result.ClockTampered ? "LỆCH GIỜ" : "GIỜ TIN CẬY";
            }
        }

        private void OnCaptureClicked(object? sender, RoutedEventArgs e)
        {
            CaptureRequested?.Invoke(this, EventArgs.Empty);
        }
    }
}
