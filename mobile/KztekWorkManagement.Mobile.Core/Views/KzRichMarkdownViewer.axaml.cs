using System;
using System.Net;
using System.Text.RegularExpressions;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Documents;
using Avalonia.Markup.Xaml;
using Avalonia.Media;

namespace KztekWorkManagement.Mobile.Views
{
    /// <summary>
    /// Trình kết xuất Markdown/HTML sạch — loại bỏ 100% thẻ HTML thô (&lt;p&gt;, &lt;strong&gt;, &lt;script&gt;...) (§20.4).
    /// </summary>
    public partial class KzRichMarkdownViewer : UserControl
    {
        private static readonly Regex ScriptStyleRegex = new(@"<(script|style)[^>]*>[\s\S]*?</\1>", RegexOptions.IgnoreCase | RegexOptions.Compiled);
        private static readonly Regex BlockBreakRegex = new(@"</?(p|div|br|li|h[1-6])[^>]*>", RegexOptions.IgnoreCase | RegexOptions.Compiled);
        private static readonly Regex StrongHtmlRegex = new(@"<(strong|b)[^>]*>([\s\S]*?)</\1>", RegexOptions.IgnoreCase | RegexOptions.Compiled);
        private static readonly Regex AnyHtmlTagRegex = new(@"<[^>]+>", RegexOptions.Compiled);
        private static readonly Regex BoldMarkdownRegex = new(@"\*\*(.+?)\*\*", RegexOptions.Compiled);

        private TextBlock? _textBlock;

        public static readonly StyledProperty<string?> ContentTextProperty =
            AvaloniaProperty.Register<KzRichMarkdownViewer, string?>(nameof(ContentText));

        public string? ContentText
        {
            get => GetValue(ContentTextProperty);
            set => SetValue(ContentTextProperty, value);
        }

        public string RenderedPlainText { get; private set; } = string.Empty;

        public KzRichMarkdownViewer()
        {
            AvaloniaXamlLoader.Load(this);
            _textBlock = this.FindControl<TextBlock>("PART_Text");
        }

        protected override void OnPropertyChanged(AvaloniaPropertyChangedEventArgs change)
        {
            base.OnPropertyChanged(change);
            if (change.Property == ContentTextProperty)
            {
                RenderFormatted(change.GetNewValue<string?>());
            }
        }

        public static string SanitizeToMarkdownText(string? raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
            var cleaned = ScriptStyleRegex.Replace(raw, string.Empty);
            cleaned = StrongHtmlRegex.Replace(cleaned, "**$2**");
            cleaned = BlockBreakRegex.Replace(cleaned, "\n");
            cleaned = AnyHtmlTagRegex.Replace(cleaned, string.Empty);
            cleaned = WebUtility.HtmlDecode(cleaned);
            cleaned = Regex.Replace(cleaned, @"\n{3,}", "\n\n").Trim();
            return cleaned;
        }

        private void RenderFormatted(string? raw)
        {
            if (_textBlock == null) return;
            _textBlock.Inlines?.Clear();

            var clean = SanitizeToMarkdownText(raw);
            if (string.IsNullOrEmpty(clean))
            {
                RenderedPlainText = "Không có mô tả chi tiết";
                _textBlock.Inlines?.Add(new Run(RenderedPlainText));
                return;
            }

            var inlines = _textBlock.Inlines;
            if (inlines == null) return;

            var lastIdx = 0;
            var plainParts = new System.Text.StringBuilder();
            foreach (Match m in BoldMarkdownRegex.Matches(clean))
            {
                if (m.Index > lastIdx)
                {
                    var seg = clean.Substring(lastIdx, m.Index - lastIdx);
                    inlines.Add(new Run(seg));
                    plainParts.Append(seg);
                }
                var boldText = m.Groups[1].Value;
                inlines.Add(new Run(boldText) { FontWeight = FontWeight.Bold });
                plainParts.Append(boldText);
                lastIdx = m.Index + m.Length;
            }
            if (lastIdx < clean.Length)
            {
                var tail = clean.Substring(lastIdx);
                inlines.Add(new Run(tail));
                plainParts.Append(tail);
            }

            RenderedPlainText = plainParts.ToString();
        }
    }
}
