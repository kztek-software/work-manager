using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Shapes;
using Avalonia.Input;
using Avalonia.Interactivity;
using Avalonia.Media;
using KztekComponentAvalonia.Controls;
using SkiaSharp;

namespace KztekWorkManagement.Mobile.Views
{
    public sealed record SignatureExportResult(
        byte[] PngBytes,
        string Sha256Hex,
        int StrokeCount,
        int PointCount);

    /// <summary>
    /// Bảng ký tên nghiệm thu cảm ứng vector chuẩn Rule R9 + GOTCHA G008 (ClipToBounds=True).
    /// Xuất PNG nhị phân qua SkiaSharp và tính băm SHA-256 chống giả mạo biên bản.
    /// </summary>
    public partial class DigitalSignaturePadView : UserControl
    {
        private readonly List<List<Point>> _strokes = new();
        private List<Point>? _activeStroke;
        private Polyline? _activePolyline;
        private bool _isDrawing;

        public event Action<SignatureExportResult>? SignatureConfirmed;

        public int StrokeCount => _strokes.Count;
        public string? LastSha256Hex { get; private set; }

        public DigitalSignaturePadView()
        {
            InitializeComponent();
        }

        /// <summary>
        /// Thêm nét vẽ vector theo tọa độ (hỗ trợ cả cảm ứng thật lẫn kiểm thử Headless XUnit).
        /// </summary>
        public void AddStroke(IReadOnlyList<Point> points)
        {
            if (points == null || points.Count < 2) return;
            var copied = new List<Point>(points);
            _strokes.Add(copied);

            var canvas = this.FindControl<Canvas>("PART_SignatureCanvas");
            if (canvas != null)
            {
                var line = new Polyline
                {
                    Stroke = new SolidColorBrush(Color.Parse("#0F172A")),
                    StrokeThickness = 2.5,
                    StrokeLineCap = PenLineCap.Round,
                    StrokeJoin = PenLineJoin.Round,
                    Points = new Points(copied)
                };
                canvas.Children.Add(line);
            }
        }

        public void ClearSignature()
        {
            _strokes.Clear();
            _activeStroke = null;
            _activePolyline = null;
            _isDrawing = false;
            LastSha256Hex = null;

            var canvas = this.FindControl<Canvas>("PART_SignatureCanvas");
            canvas?.Children.Clear();

            var digestText = this.FindControl<TextBlock>("PART_DigestText");
            if (digestText != null) digestText.Text = "SHA-256: Chưa phát sinh";

            var badge = this.FindControl<KzBadge>("PART_HashBadge");
            if (badge != null) badge.Text = "CHƯA KÝ";
        }

        /// <summary>
        /// Kết xuất toàn bộ nét vẽ vector thành ảnh PNG nền trắng + băm SHA-256.
        /// </summary>
        public SignatureExportResult ExportPngWithSha256(int width = 600, int height = 240)
        {
            if (_strokes.Count == 0)
            {
                throw new InvalidOperationException("Chưa có nét ký tên để xuất biên bản.");
            }

            using var surface = SKSurface.Create(new SKImageInfo(width, height, SKColorType.Rgba8888, SKAlphaType.Premul));
            var skCanvas = surface.Canvas;
            skCanvas.Clear(SKColors.White);

            using var paint = new SKPaint
            {
                Color = new SKColor(15, 23, 42),
                StrokeWidth = 3f,
                IsAntialias = true,
                Style = SKPaintStyle.Stroke,
                StrokeCap = SKStrokeCap.Round,
                StrokeJoin = SKStrokeJoin.Round
            };

            var totalPoints = 0;
            foreach (var stroke in _strokes)
            {
                if (stroke.Count < 2) continue;
                using var path = new SKPath();
                path.MoveTo((float)stroke[0].X, (float)stroke[0].Y);
                totalPoints++;
                for (var i = 1; i < stroke.Count; i++)
                {
                    path.LineTo((float)stroke[i].X, (float)stroke[i].Y);
                    totalPoints++;
                }
                skCanvas.DrawPath(path, paint);
            }

            skCanvas.Flush();
            using var image = surface.Snapshot();
            using var encoded = image.Encode(SKEncodedImageFormat.Png, 100);
            var pngBytes = encoded.ToArray();
            var sha256 = Convert.ToHexString(SHA256.HashData(pngBytes)).ToLowerInvariant();
            LastSha256Hex = sha256;

            var digestText = this.FindControl<TextBlock>("PART_DigestText");
            if (digestText != null) digestText.Text = $"SHA-256: {sha256[..16]}...";

            var badge = this.FindControl<KzBadge>("PART_HashBadge");
            if (badge != null) badge.Text = "ĐÃ KÝ SHA-256";

            return new SignatureExportResult(pngBytes, sha256, _strokes.Count, totalPoints);
        }

        private void OnCanvasPointerPressed(object? sender, PointerPressedEventArgs e)
        {
            var canvas = this.FindControl<Canvas>("PART_SignatureCanvas");
            if (canvas == null) return;

            var pt = e.GetPosition(canvas);
            _isDrawing = true;
            _activeStroke = new List<Point> { pt };
            _strokes.Add(_activeStroke);

            _activePolyline = new Polyline
            {
                Stroke = new SolidColorBrush(Color.Parse("#0F172A")),
                StrokeThickness = 2.5,
                StrokeLineCap = PenLineCap.Round,
                StrokeJoin = PenLineJoin.Round,
                Points = new Points { pt }
            };
            canvas.Children.Add(_activePolyline);
        }

        private void OnCanvasPointerMoved(object? sender, PointerEventArgs e)
        {
            if (!_isDrawing || _activeStroke == null || _activePolyline == null) return;
            var canvas = this.FindControl<Canvas>("PART_SignatureCanvas");
            if (canvas == null) return;

            var pt = e.GetPosition(canvas);
            _activeStroke.Add(pt);
            _activePolyline.Points.Add(pt);
        }

        private void OnCanvasPointerReleased(object? sender, PointerReleasedEventArgs e)
        {
            _isDrawing = false;
            _activeStroke = null;
            _activePolyline = null;
        }

        private void OnClearClicked(object? sender, RoutedEventArgs e) => ClearSignature();

        private void OnConfirmClicked(object? sender, RoutedEventArgs e)
        {
            if (_strokes.Count == 0) return;
            var result = ExportPngWithSha256();
            SignatureConfirmed?.Invoke(result);
        }
    }
}
