using System;
using System.Globalization;
using Avalonia.Data.Converters;
using Avalonia.Media;

namespace KztekWorkManagement.Mobile.Common
{
    public class StatusToBrushConverter : IValueConverter
    {
        public static readonly StatusToBrushConverter Instance = new();

        public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            var status = value?.ToString()?.ToUpperInvariant() ?? "";
            return status switch
            {
                "TODO" => new SolidColorBrush(Color.Parse("#2563EB")),
                "IN_PROGRESS" => new SolidColorBrush(Color.Parse("#D94814")), // WCAG AA KZTEK Orange
                "IN_REVIEW" => new SolidColorBrush(Color.Parse("#7C3AED")),
                "DONE" => new SolidColorBrush(Color.Parse("#059669")),
                "OPEN" => new SolidColorBrush(Color.Parse("#DC2626")),
                "ACKNOWLEDGED" => new SolidColorBrush(Color.Parse("#4A3F8C")), // KZTEK Navy light
                "TRIAGED" => new SolidColorBrush(Color.Parse("#D97706")),
                "RESOLVED" => new SolidColorBrush(Color.Parse("#059669")),
                "CLOSED" => new SolidColorBrush(Color.Parse("#059669")),
                "CANCELLED" => new SolidColorBrush(Color.Parse("#64748B")),
                _ => new SolidColorBrush(Color.Parse("#64748B"))
            };
        }

        public object? ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture) => throw new NotImplementedException();
    }

    public class PriorityToColorConverter : IValueConverter
    {
        public static readonly PriorityToColorConverter Instance = new();

        public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            var priority = value?.ToString()?.ToUpperInvariant() ?? "";
            return priority switch
            {
                "URGENT" => new SolidColorBrush(Color.Parse("#DC2626")),
                "HIGH" => new SolidColorBrush(Color.Parse("#D97706")),
                "MEDIUM" => new SolidColorBrush(Color.Parse("#2563EB")),
                "LOW" => new SolidColorBrush(Color.Parse("#059669")),
                _ => new SolidColorBrush(Color.Parse("#64748B"))
            };
        }

        public object? ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture) => throw new NotImplementedException();
    }

    public class TicketCanResolveConverter : IValueConverter
    {
        public static readonly TicketCanResolveConverter Instance = new();

        public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            var status = value?.ToString()?.ToUpperInvariant() ?? "";
            return !string.IsNullOrEmpty(status) && status != "RESOLVED" && status != "CLOSED" && status != "CANCELLED";
        }

        public object? ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture) => throw new NotImplementedException();
    }

    public class BooleanToVisibilityConverter : IValueConverter
    {
        public static readonly BooleanToVisibilityConverter Instance = new();

        public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            if (value is bool b)
            {
                return b;
            }
            return false;
        }

        public object? ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture) => throw new NotImplementedException();
    }

    public class InvertedBooleanConverter : IValueConverter
    {
        public static readonly InvertedBooleanConverter Instance = new();

        public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            if (value is bool b) return !b;
            return true;
        }

        public object? ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture) => throw new NotImplementedException();
    }

    public class StringToInitialsConverter : IValueConverter
    {
        public static readonly StringToInitialsConverter Instance = new();

        public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            var name = value?.ToString()?.Trim() ?? "";
            if (string.IsNullOrEmpty(name)) return "K";

            var parts = name.Split(' ', StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length == 1) return parts[0].Substring(0, Math.Min(2, parts[0].Length)).ToUpperInvariant();
            return $"{parts[0][0]}{parts[^1][0]}".ToUpperInvariant();
        }

        public object? ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture) => throw new NotImplementedException();
    }
}
