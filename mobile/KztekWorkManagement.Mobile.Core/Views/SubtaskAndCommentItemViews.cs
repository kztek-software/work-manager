using Avalonia;
using Avalonia.Controls;
using Avalonia.Data;
using Avalonia.Layout;
using Avalonia.Media;
using KztekWorkManagement.Mobile.Models;

namespace KztekWorkManagement.Mobile.Views
{
    /// <summary>
    /// UserControl nguyên tử hiển thị 1 dòng Subtask (§20.4).
    /// </summary>
    public class SubtaskItemView : UserControl
    {
        public SubtaskItemView()
        {
            var grid = new Grid
            {
                ColumnDefinitions = new ColumnDefinitions("Auto,*"),
                Margin = new Thickness(0, 4),
                VerticalAlignment = VerticalAlignment.Center
            };

            var check = new CheckBox
            {
                Margin = new Thickness(0, 0, 8, 0),
                VerticalAlignment = VerticalAlignment.Center
            };
            check.Bind(CheckBox.IsCheckedProperty, new Binding(nameof(Subtask.Done)));

            var title = new TextBlock
            {
                FontSize = 13,
                VerticalAlignment = VerticalAlignment.Center,
                TextWrapping = TextWrapping.Wrap
            };
            title.Bind(TextBlock.TextProperty, new Binding(nameof(Subtask.Title)));
            Grid.SetColumn(title, 1);

            grid.Children.Add(check);
            grid.Children.Add(title);
            Content = grid;
        }
    }

    /// <summary>
    /// UserControl nguyên tử hiển thị 1 dòng Bình luận kết xuất sạch qua KzRichMarkdownViewer (§20.4).
    /// </summary>
    public class CommentItemView : UserControl
    {
        public CommentItemView()
        {
            var card = new Border { Margin = new Thickness(0, 0, 0, 8) };
            card.Classes.Add("kz-subtle-box");

            var header = new Grid
            {
                ColumnDefinitions = new ColumnDefinitions("*,Auto"),
                VerticalAlignment = VerticalAlignment.Center
            };

            var author = new TextBlock
            {
                FontSize = 12,
                FontWeight = FontWeight.Bold,
                VerticalAlignment = VerticalAlignment.Center
            };
            author.Bind(TextBlock.TextProperty, new Binding("Author.Name") { FallbackValue = "Người dùng" });
            author.Bind(TextBlock.ForegroundProperty, this.GetResourceObservable("KzPrimary"));

            var time = new TextBlock
            {
                FontSize = 10,
                VerticalAlignment = VerticalAlignment.Center
            };
            time.Bind(TextBlock.TextProperty, new Binding(nameof(CommentItem.CreatedAt)) { StringFormat = "{0:dd/MM HH:mm}" });
            time.Bind(TextBlock.ForegroundProperty, this.GetResourceObservable("KzTextMuted"));
            Grid.SetColumn(time, 1);

            header.Children.Add(author);
            header.Children.Add(time);

            var bodyViewer = new KzRichMarkdownViewer();
            bodyViewer.Bind(KzRichMarkdownViewer.ContentTextProperty, new Binding(nameof(CommentItem.Body)));

            card.Child = new StackPanel
            {
                Spacing = 4,
                Children = { header, bodyViewer }
            };

            Content = card;
        }
    }
}
