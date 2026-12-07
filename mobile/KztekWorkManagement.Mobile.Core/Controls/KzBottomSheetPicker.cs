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
    public sealed class KzPickerItem
    {
        public string Value { get; set; } = string.Empty;
        public string Label { get; set; } = string.Empty;

        public KzPickerItem() { }
        public KzPickerItem(string value, string label)
        {
            Value = value;
            Label = label;
        }
    }

    /// <summary>
    /// Bộ chọn dạng Bottom-Sheet/Dropdown danh sách chọn an toàn cho Dự án & Người nhận (Rule R9 + A4-UX-02).
    /// </summary>
    public class KzBottomSheetPicker : UserControl
    {
        private readonly Button _triggerButton;
        private readonly TextBlock _triggerLabel;
        private readonly Border _sheetContainer;
        private readonly StackPanel _optionsPanel;
        private bool _isExpanded;

        public static readonly StyledProperty<string> PlaceholderProperty =
            AvaloniaProperty.Register<KzBottomSheetPicker, string>(nameof(Placeholder), "Chọn mục...");

        public static readonly StyledProperty<IEnumerable<KzPickerItem>?> ItemsSourceProperty =
            AvaloniaProperty.Register<KzBottomSheetPicker, IEnumerable<KzPickerItem>?>(nameof(ItemsSource));

        public static readonly StyledProperty<string?> SelectedValueProperty =
            AvaloniaProperty.Register<KzBottomSheetPicker, string?>(
                nameof(SelectedValue),
                defaultBindingMode: BindingMode.TwoWay);

        public string Placeholder
        {
            get => GetValue(PlaceholderProperty);
            set => SetValue(PlaceholderProperty, value);
        }

        public IEnumerable<KzPickerItem>? ItemsSource
        {
            get => GetValue(ItemsSourceProperty);
            set => SetValue(ItemsSourceProperty, value);
        }

        public string? SelectedValue
        {
            get => GetValue(SelectedValueProperty);
            set => SetValue(SelectedValueProperty, value);
        }

        public KzBottomSheetPicker()
        {
            _triggerLabel = new TextBlock
            {
                FontSize = 13,
                FontWeight = FontWeight.Medium,
                VerticalAlignment = VerticalAlignment.Center
            };

            _triggerButton = new KzButton
            {
                KzVariant = "Outline",
                HorizontalAlignment = HorizontalAlignment.Stretch,
                HorizontalContentAlignment = HorizontalAlignment.Left,
                MinHeight = 44,
                Content = _triggerLabel
            };

            _optionsPanel = new StackPanel { Spacing = 4 };
            _sheetContainer = new Border
            {
                IsVisible = false,
                CornerRadius = new CornerRadius(12),
                BorderThickness = new Thickness(1),
                Padding = new Thickness(8),
                Margin = new Thickness(0, 6, 0, 0),
                Child = _optionsPanel
            };
            _triggerButton.Click += (_, _) =>
            {
                _isExpanded = !_isExpanded;
                _sheetContainer.IsVisible = _isExpanded;
            };
            _sheetContainer.Bind(Border.BackgroundProperty, this.GetResourceObservable("KzCardBackground"));
            _sheetContainer.Bind(Border.BorderBrushProperty, this.GetResourceObservable("KzBorder"));

            Content = new StackPanel
            {
                Children = { _triggerButton, _sheetContainer }
            };
            RefreshUi();
        }

        protected override void OnPropertyChanged(AvaloniaPropertyChangedEventArgs change)
        {
            base.OnPropertyChanged(change);
            if (change.Property == ItemsSourceProperty ||
                change.Property == SelectedValueProperty ||
                change.Property == PlaceholderProperty)
            {
                if (_triggerLabel != null && _optionsPanel != null) RefreshUi();
            }
        }

        private void RefreshUi()
        {
            var items = ItemsSource?.ToList() ?? new List<KzPickerItem>();
            var selected = items.FirstOrDefault(i =>
                string.Equals(i.Value, SelectedValue, StringComparison.OrdinalIgnoreCase));
            _triggerLabel.Text = selected != null ? selected.Label : Placeholder;

            _optionsPanel.Children.Clear();
            foreach (var item in items)
            {
                var isSelected = selected != null && item.Value == selected.Value;
                var optBtn = new KzButton
                {
                    KzVariant = isSelected ? "Accent" : "Outline",
                    HorizontalAlignment = HorizontalAlignment.Stretch,
                    HorizontalContentAlignment = HorizontalAlignment.Left,
                    MinHeight = 38,
                    Content = new TextBlock
                    {
                        Text = item.Label,
                        FontSize = 13,
                        VerticalAlignment = VerticalAlignment.Center
                    }
                };
                optBtn.Click += (_, _) =>
                {
                    SelectedValue = item.Value;
                    _isExpanded = false;
                    _sheetContainer.IsVisible = false;
                };
                _optionsPanel.Children.Add(optBtn);
            }
        }
    }
}
