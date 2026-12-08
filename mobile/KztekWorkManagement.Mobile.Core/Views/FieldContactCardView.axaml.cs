using System;
using System.Text.RegularExpressions;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Interactivity;

namespace KztekWorkManagement.Mobile.Views
{
    /// <summary>
    /// Thẻ liên hệ hiện trường 1 chạm (A4-UX-03 / Rule R9 + GOTCHA G008):
    /// Nút bấm >= 48px gọi trực tiếp tel: hoặc mở Zalo (https://zalo.me/{phone}).
    /// </summary>
    public partial class FieldContactCardView : UserControl
    {
        public static readonly StyledProperty<string> ContactNameProperty =
            AvaloniaProperty.Register<FieldContactCardView, string>(nameof(ContactName), "Chưa có người liên hệ");

        public static readonly StyledProperty<string> ContactPhoneProperty =
            AvaloniaProperty.Register<FieldContactCardView, string>(nameof(ContactPhone), string.Empty);

        public string ContactName
        {
            get => GetValue(ContactNameProperty);
            set => SetValue(ContactNameProperty, value);
        }

        public string ContactPhone
        {
            get => GetValue(ContactPhoneProperty);
            set => SetValue(ContactPhoneProperty, value);
        }

        public event Action<string>? LaunchUriRequested;

        public FieldContactCardView()
        {
            InitializeComponent();
            SyncLabels();
        }

        public string BuildTelUri()
        {
            var digits = SanitizePhoneDigits(ContactPhone);
            return string.IsNullOrEmpty(digits) ? string.Empty : $"tel:{digits}";
        }

        public string BuildZaloUri()
        {
            var digits = SanitizePhoneDigits(ContactPhone);
            return string.IsNullOrEmpty(digits) ? string.Empty : $"https://zalo.me/{digits}";
        }

        protected override void OnPropertyChanged(AvaloniaPropertyChangedEventArgs change)
        {
            base.OnPropertyChanged(change);
            if (change.Property == ContactNameProperty || change.Property == ContactPhoneProperty)
            {
                SyncLabels();
            }
        }

        private void SyncLabels()
        {
            var nameBlock = this.FindControl<TextBlock>("PART_ContactName");
            var phoneBlock = this.FindControl<TextBlock>("PART_ContactPhone");
            if (nameBlock != null) nameBlock.Text = string.IsNullOrWhiteSpace(ContactName) ? "Chưa có người liên hệ" : ContactName;
            if (phoneBlock != null) phoneBlock.Text = string.IsNullOrWhiteSpace(ContactPhone) ? "—" : ContactPhone;
        }

        private static string SanitizePhoneDigits(string? raw)
        {
            return Regex.Replace(raw ?? string.Empty, @"[^\d+]", string.Empty);
        }

        private void OnCallClicked(object? sender, RoutedEventArgs e)
        {
            var uri = BuildTelUri();
            if (!string.IsNullOrEmpty(uri)) LaunchUriRequested?.Invoke(uri);
        }

        private void OnZaloClicked(object? sender, RoutedEventArgs e)
        {
            var uri = BuildZaloUri();
            if (!string.IsNullOrEmpty(uri)) LaunchUriRequested?.Invoke(uri);
        }
    }
}
