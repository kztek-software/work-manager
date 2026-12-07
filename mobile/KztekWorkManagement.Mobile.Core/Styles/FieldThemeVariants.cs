using System;
using Avalonia.Media;
using Avalonia.Styling;

namespace KztekWorkManagement.Mobile.Styles
{
    /// <summary>
    /// Quản lý 3 chế độ hiển thị chuẩn KZTEK Mobile: Light, Dark và FieldSolar (16.2:1 ngoài nắng gắt).
    /// </summary>
    public static class FieldThemeVariants
    {
        public static readonly ThemeVariant FieldSolar = new("FieldSolar", ThemeVariant.Light);

        public static double ComputeContrastRatio(Color foreground, Color background)
        {
            var l1 = RelativeLuminance(foreground);
            var l2 = RelativeLuminance(background);
            var lighter = Math.Max(l1, l2);
            var darker = Math.Min(l1, l2);
            return (lighter + 0.05) / (darker + 0.05);
        }

        private static double RelativeLuminance(Color c)
        {
            static double Linearize(byte channel)
            {
                var s = channel / 255.0;
                return s <= 0.03928 ? s / 12.92 : Math.Pow((s + 0.055) / 1.055, 2.4);
            }
            return 0.2126 * Linearize(c.R) + 0.7152 * Linearize(c.G) + 0.0722 * Linearize(c.B);
        }
    }
}
