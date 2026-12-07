using System;
using System.Collections.Generic;
using System.Linq;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Data;
using Avalonia.Layout;
using Avalonia.Media;

namespace KztekComponentAvalonia.Controls
{
    public sealed class KzPillOption
    {
        public string Value { get; set; } = string.Empty;
        public string Label { get; set; } = string.Empty;

        public KzPillOption() { }
        public KzPillOption(string value, string label)
        {
            Value = value;
            Label = label;
        }
    }

    /// <summary>
    /// Bộ chọn dạng Segmented Pills thay thế hoàn toàn TextBox nhập enum thô (Rule R9 + A4-UX-02).
    /// </summary>
    public class KzSegmentedPills : UserControl
    {
        private readonly WrapPanel _panel;

        public static readonly StyledProperty<IEnumerable<KzPillOption>?> ItemsSourceProperty =
            AvaloniaProperty.Register<KzSegmentedPills, IEnumerable<KzPillOption>?>(nameof(ItemsSource));

        public static readonly StyledProperty<string?> SelectedValueProperty =
            AvaloniaProperty.Register<KzSegmentedPills, string?>(
                nameof(SelectedValue),
                defaultBindingMode: BindingMode.TwoWay);

        public IEnumerable<KzPillOption>? ItemsSource
        {
            get => GetValue(ItemsSourceProperty);
            set => SetValue(ItemsSourceProperty, value);
        }

        public string? SelectedValue
        {
            get => GetValue(SelectedValueProperty);
            set => SetValue(SelectedValueProperty, value);
        }

        public KzSegmentedPills()
        {
            _panel = new WrapPanel
            {
                Orientation = Orientation.Horizontal
            };
            Content = _panel;
        }

        protected override void OnPropertyChanged(AvaloniaPropertyChangedEventArgs change)
        {
            base.OnPropertyChanged(change);
            if (change.Property == ItemsSourceProperty || change.Property == SelectedValueProperty)
            {
                RebuildPills();
            }
        }

        private void RebuildPills()
        {
            _panel.Children.Clear();
            var items = ItemsSource?.ToList();
            if (items == null || items.Count == 0) return;

            var current = SelectedValue ?? string.Empty;
            foreach (var opt in items)
            {
                var isSelected = string.Equals(opt.Value, current, StringComparison.OrdinalIgnoreCase);
                var btn = new KzButton
                {
                    KzVariant = isSelected ? "Accent" : "Outline",
                    MinHeight = 36,
                    Padding = new Thickness(12, 6),
                    Margin = new Thickness(0, 0, 6, 6),
                    CornerRadius = new CornerRadius(999),
                    Content = new TextBlock
                    {
                        Text = opt.Label,
                        FontSize = 12,
                        FontWeight = isSelected ? FontWeight.Bold : FontWeight.Medium,
                        VerticalAlignment = VerticalAlignment.Center
                    }
                };
                if (isSelected && btn.Content is TextBlock tb)
                {
                    tb.Bind(TextBlock.ForegroundProperty, this.GetResourceObservable("KzOnAccentForeground"));
                }
                btn.Click += (_, _) => SelectedValue = opt.Value;
                _panel.Children.Add(btn);
            }
        }
    }
}
