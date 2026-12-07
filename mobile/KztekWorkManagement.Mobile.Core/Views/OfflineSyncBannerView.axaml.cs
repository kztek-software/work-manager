using System;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Interactivity;
using KztekComponentAvalonia.Controls;
using KztekWorkManagement.Mobile.Storage;

namespace KztekWorkManagement.Mobile.Views
{
    /// <summary>
    /// Thanh trạng thái đồng bộ Offline tại Grid.Row="1" (A4-UI-03 / Rule R9).
    /// Hiển thị trạng thái mạng, số mục chờ SQLite WAL và thanh tiến trình % từng mảnh.
    /// </summary>
    public partial class OfflineSyncBannerView : UserControl
    {
        public static readonly StyledProperty<bool> IsOfflineProperty =
            AvaloniaProperty.Register<OfflineSyncBannerView, bool>(nameof(IsOffline), false);

        public static readonly StyledProperty<int> PendingCountProperty =
            AvaloniaProperty.Register<OfflineSyncBannerView, int>(nameof(PendingCount), 0);

        public static readonly StyledProperty<int> ProgressPercentProperty =
            AvaloniaProperty.Register<OfflineSyncBannerView, int>(nameof(ProgressPercent), 0);

        public static readonly StyledProperty<string> StatusMessageProperty =
            AvaloniaProperty.Register<OfflineSyncBannerView, string>(
                nameof(StatusMessage),
                "Đã đồng bộ đầy đủ");

        public bool IsOffline
        {
            get => GetValue(IsOfflineProperty);
            set => SetValue(IsOfflineProperty, value);
        }

        public int PendingCount
        {
            get => GetValue(PendingCountProperty);
            set => SetValue(PendingCountProperty, value);
        }

        public int ProgressPercent
        {
            get => GetValue(ProgressPercentProperty);
            set => SetValue(ProgressPercentProperty, value);
        }

        public string StatusMessage
        {
            get => GetValue(StatusMessageProperty);
            set => SetValue(StatusMessageProperty, value);
        }

        public event EventHandler? SyncRequested;

        public OfflineSyncBannerView()
        {
            InitializeComponent();
            RefreshUi();
        }

        public void ApplyProgress(OfflineSyncProgress progress)
        {
            IsOffline = progress.IsOffline;
            PendingCount = progress.TotalPending;
            ProgressPercent = Math.Clamp(progress.ProgressPercent, 0, 100);
            StatusMessage = progress.StatusMessage;
            RefreshUi();
        }

        protected override void OnPropertyChanged(AvaloniaPropertyChangedEventArgs change)
        {
            base.OnPropertyChanged(change);
            if (change.Property == IsOfflineProperty ||
                change.Property == PendingCountProperty ||
                change.Property == ProgressPercentProperty ||
                change.Property == StatusMessageProperty)
            {
                RefreshUi();
            }
        }

        private void RefreshUi()
        {
            var badge = this.FindControl<KzBadge>("PART_StatusBadge");
            var text = this.FindControl<TextBlock>("PART_StatusText");
            var bar = this.FindControl<ProgressBar>("PART_SyncProgress");

            if (badge != null)
            {
                badge.Text = IsOffline ? "OFFLINE" : (PendingCount > 0 ? $"SYNC {ProgressPercent}%" : "ONLINE");
            }
            if (text != null)
            {
                text.Text = StatusMessage;
            }
            if (bar != null)
            {
                bar.Value = Math.Clamp(ProgressPercent, 0, 100);
                bar.IsVisible = PendingCount > 0 || (ProgressPercent > 0 && ProgressPercent < 100);
            }
        }

        private void OnSyncNowClicked(object? sender, RoutedEventArgs e)
        {
            SyncRequested?.Invoke(this, EventArgs.Empty);
        }
    }
}
