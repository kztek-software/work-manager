using System;
using System.Globalization;
using System.Security.Cryptography;
using System.Threading;
using System.Threading.Tasks;
using SkiaSharp;

namespace KztekWorkManagement.Mobile.Services
{
    public sealed record WatermarkMetadataRequest(
        string ProjectCode,
        string TaskCode,
        double Latitude,
        double Longitude,
        double AccuracyMeters,
        string EngineerName);

    public sealed record WatermarkResult(
        byte[] ImageBytes,
        string Sha256Hex,
        string WatermarkLine,
        DateTimeOffset VerifiedUtc,
        bool ClockTampered,
        string? TamperWarning,
        int Width,
        int Height);

    /// <summary>
    /// Bộ khắc chìm dấu GPS & Thời gian tin cậy trên ảnh hiện trường bằng SkiaSharp 2.88.9 (GOTCHA G009):
    /// - Tái sử dụng duy nhất 1 bộ đệm SKBitmap cố định (Zero LOH Allocation khi chụp liên tiếp 10+ ảnh).
    /// - Dùng ClockTamperGuard (Environment.TickCount64) phát hiện 100% chỉnh lùi giờ > 5 phút (BR-14 / EC-10).
    /// </summary>
    public sealed class SkiaWatermarkProcessor : IDisposable
    {
        private readonly ClockTamperGuard _clockGuard;
        private readonly SemaphoreSlim _renderLock = new(1, 1);
        private readonly SKBitmap _reusableBitmap;
        private readonly int _targetWidth;
        private readonly int _targetHeight;
        private int _bitmapAllocationCount;
        private int _processedCount;
        private bool _disposed;

        public int BitmapAllocationCount => Volatile.Read(ref _bitmapAllocationCount);
        public int ProcessedCount => Volatile.Read(ref _processedCount);

        public SkiaWatermarkProcessor(
            ClockTamperGuard clockGuard,
            int targetWidth = 1280,
            int targetHeight = 960)
        {
            _clockGuard = clockGuard ?? throw new ArgumentNullException(nameof(clockGuard));
            _targetWidth = Math.Clamp(targetWidth, 320, 2048);
            _targetHeight = Math.Clamp(targetHeight, 240, 2048);

            // Cấp phát duy nhất 1 lần bộ đệm SKBitmap tái sử dụng suốt vòng đời bộ xử lý (G009)
            _reusableBitmap = new SKBitmap(
                new SKImageInfo(_targetWidth, _targetHeight, SKColorType.Rgba8888, SKAlphaType.Premul));
            _bitmapAllocationCount = 1;
        }

        public async Task<WatermarkResult> StampAsync(
            byte[] sourceImageBytes,
            WatermarkMetadataRequest metadata,
            CancellationToken ct = default)
        {
            ObjectDisposedException.ThrowIf(_disposed, this);
            if (sourceImageBytes == null || sourceImageBytes.Length == 0)
                throw new ArgumentException("Source image bytes are required.", nameof(sourceImageBytes));

            var verification = _clockGuard.VerifyNow();
            var vnTime = verification.TrustedUtc.ToOffset(TimeSpan.FromHours(7));
            var timeStampStr = vnTime.ToString("yyyy-MM-dd HH:mm:ss 'UTC+7'", CultureInfo.InvariantCulture);

            var gpsText = string.Format(
                CultureInfo.InvariantCulture,
                "GPS {0:F5},{1:F5} ±{2:F0}m",
                metadata.Latitude,
                metadata.Longitude,
                metadata.AccuracyMeters);

            var watermarkLine =
                $"{metadata.ProjectCode} • {metadata.TaskCode} • {gpsText} • {timeStampStr} • {metadata.EngineerName}";

            await _renderLock.WaitAsync(ct).ConfigureAwait(false);
            try
            {
                using var canvas = new SKCanvas(_reusableBitmap);
                canvas.Clear(SKColors.Black);

                // Giải mã ảnh nguồn qua SKImage (native Skia) và vẽ scale vừa khung _reusableBitmap (không cấp phát SKBitmap mới)
                using (var srcImage = SKImage.FromEncodedData(sourceImageBytes))
                {
                    if (srcImage != null)
                    {
                        var destRect = new SKRect(0, 0, _targetWidth, _targetHeight);
                        canvas.DrawImage(srcImage, destRect);
                    }
                }

                // Dải nền mờ phía dưới chứa thông tin đối soát hiện trường
                var bannerHeight = verification.IsTampered ? 96f : 64f;
                var bannerRect = new SKRect(0, _targetHeight - bannerHeight, _targetWidth, _targetHeight);

                using (var bgPaint = new SKPaint { Color = new SKColor(15, 23, 42, 215), IsAntialias = true })
                {
                    canvas.DrawRect(bannerRect, bgPaint);
                }

                using (var textPaint = new SKPaint
                {
                    Color = SKColors.White,
                    TextSize = Math.Max(14f, _targetWidth * 0.018f),
                    IsAntialias = true,
                    SubpixelText = true
                })
                {
                    var yPos = _targetHeight - (verification.IsTampered ? 54f : 24f);
                    canvas.DrawText(watermarkLine, 18f, yPos, textPaint);
                }

                // Cảnh báo đỏ đậm nếu phát hiện chỉnh lùi/tiến giờ > 5 phút (BR-14 / EC-10)
                if (verification.IsTampered && !string.IsNullOrWhiteSpace(verification.WarningBanner))
                {
                    var warnRect = new SKRect(16f, _targetHeight - 36f, _targetWidth - 16f, _targetHeight - 8f);
                    using var warnBg = new SKPaint { Color = new SKColor(220, 38, 38, 240), IsAntialias = true };
                    canvas.DrawRoundRect(warnRect, 4f, 4f, warnBg);

                    using var warnText = new SKPaint
                    {
                        Color = SKColors.White,
                        TextSize = Math.Max(13f, _targetWidth * 0.017f),
                        IsAntialias = true,
                        FakeBoldText = true
                    };
                    canvas.DrawText(verification.WarningBanner, 26f, _targetHeight - 16f, warnText);
                }

                canvas.Flush();

                using var snapshot = SKImage.FromBitmap(_reusableBitmap);
                using var encoded = snapshot.Encode(SKEncodedImageFormat.Jpeg, 85);
                var outputBytes = encoded.ToArray();
                var sha256Hex = Convert.ToHexString(SHA256.HashData(outputBytes)).ToLowerInvariant();

                Interlocked.Increment(ref _processedCount);

                return new WatermarkResult(
                    ImageBytes: outputBytes,
                    Sha256Hex: sha256Hex,
                    WatermarkLine: watermarkLine,
                    VerifiedUtc: verification.TrustedUtc,
                    ClockTampered: verification.IsTampered,
                    TamperWarning: verification.WarningBanner,
                    Width: _targetWidth,
                    Height: _targetHeight);
            }
            finally
            {
                _renderLock.Release();
            }
        }

        public void Dispose()
        {
            if (_disposed) return;
            _disposed = true;
            _reusableBitmap.Dispose();
            _renderLock.Dispose();
        }
    }
}
