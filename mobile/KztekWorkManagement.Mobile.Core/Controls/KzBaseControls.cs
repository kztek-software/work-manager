using System;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Layout;

namespace KztekComponentAvalonia.Controls
{
    /// <summary>
    /// Nút bấm chuẩn KZTEK (Rule R9 + R14.1: căn giữa dọc & ngang tuyệt đối).
    /// </summary>
    public class KzButton : Button
    {
        protected override Type StyleKeyOverride => typeof(Button);

        public static readonly StyledProperty<string> KzVariantProperty =
            AvaloniaProperty.Register<KzButton, string>(nameof(KzVariant), "Outline");

        public string KzVariant
        {
            get => GetValue(KzVariantProperty);
            set => SetValue(KzVariantProperty, value);
        }

        public KzButton()
        {
            VerticalContentAlignment = VerticalAlignment.Center;
            HorizontalContentAlignment = HorizontalAlignment.Center;
            ApplyVariantClass("Outline");
        }

        protected override void OnPropertyChanged(AvaloniaPropertyChangedEventArgs change)
        {
            base.OnPropertyChanged(change);
            if (change.Property == KzVariantProperty)
            {
                ApplyVariantClass(change.GetNewValue<string>() ?? "Outline");
            }
        }

        private void ApplyVariantClass(string variant)
        {
            Classes.Remove("kz-btn-primary");
            Classes.Remove("kz-btn-accent");
            Classes.Remove("kz-btn-outline");
            Classes.Remove("kz-btn-danger-outline");

            var cls = variant.ToLowerInvariant() switch
            {
                "primary" => "kz-btn-primary",
                "accent" => "kz-btn-accent",
                "danger" => "kz-btn-danger-outline",
                _ => "kz-btn-outline"
            };
            Classes.Add(cls);
        }
    }

    /// <summary>
    /// Ô nhập liệu chuẩn KZTEK (Rule R9 + R14.1: VerticalContentAlignment=Center).
    /// </summary>
    public class KzTextBox : TextBox
    {
        protected override Type StyleKeyOverride => typeof(TextBox);

        public KzTextBox()
        {
            Classes.Add("kz-input");
            VerticalContentAlignment = VerticalAlignment.Center;
        }
    }

    /// <summary>
    /// Ô tìm kiếm chuẩn KZTEK (Rule R9).
    /// </summary>
    public class KzSearchBox : KzTextBox
    {
        public KzSearchBox()
        {
            Watermark = "Tìm kiếm công việc, mã số, người thực hiện...";
        }
    }

    /// <summary>
    /// Thẻ chứa nội dung chuẩn KZTEK dùng DynamicResource Light/Dark/FieldSolar (Rule R9 + GOTCHA G008).
    /// Bắt buộc ClipToBounds=true để cắt gọn ảnh/nền bên trong khung bo góc.
    /// </summary>
    public class KzCard : Border
    {
        protected override Type StyleKeyOverride => typeof(Border);

        public KzCard()
        {
            Classes.Add("kz-card");
            ClipToBounds = true;
        }
    }

    /// <summary>
    /// Nhãn trạng thái / ưu tiên dạng viên thuốc chuẩn KZTEK (Rule R9).
    /// </summary>
    public class KzBadge : Border
    {
        protected override Type StyleKeyOverride => typeof(Border);

        private readonly TextBlock _label;

        public static readonly StyledProperty<string> TextProperty =
            AvaloniaProperty.Register<KzBadge, string>(nameof(Text), string.Empty);

        public string Text
        {
            get => GetValue(TextProperty);
            set => SetValue(TextProperty, value);
        }

        public KzBadge()
        {
            CornerRadius = new CornerRadius(6);
            Padding = new Thickness(8, 3);
            VerticalAlignment = VerticalAlignment.Center;
            _label = new TextBlock
            {
                FontSize = 11,
                FontWeight = Avalonia.Media.FontWeight.Bold,
                VerticalAlignment = VerticalAlignment.Center,
                HorizontalAlignment = HorizontalAlignment.Center
            };
            _label.Bind(TextBlock.ForegroundProperty, this.GetResourceObservable("KzOnAccentForeground"));
            Child = _label;
        }

        protected override void OnPropertyChanged(AvaloniaPropertyChangedEventArgs change)
        {
            base.OnPropertyChanged(change);
            if (change.Property == TextProperty)
            {
                _label.Text = change.GetNewValue<string>() ?? string.Empty;
            }
        }
    }

    /// <summary>
    /// Thanh tiêu đề ghim cố định ngoài ScrollViewer (Rule R9 + GOTCHAS G012).
    /// </summary>
    public class KzHeaderBar : Border
    {
        protected override Type StyleKeyOverride => typeof(Border);

        public KzHeaderBar()
        {
            Padding = new Thickness(16, 10);
            BorderThickness = new Thickness(0, 0, 0, 1);
            this.Bind(BackgroundProperty, this.GetResourceObservable("KzNavBackground"));
            this.Bind(BorderBrushProperty, this.GetResourceObservable("KzBorder"));
        }
    }
}
