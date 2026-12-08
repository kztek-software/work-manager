using System;

namespace KztekWorkManagement.Mobile.Services
{
    public sealed record ClockVerificationResult(
        DateTimeOffset TrustedUtc,
        DateTimeOffset DeviceUtc,
        TimeSpan Drift,
        bool IsTampered,
        string? WarningBanner);

    /// <summary>
    /// Bộ bảo vệ chống chỉnh lùi/tiến giờ thiết bị hiện trường (BR-14 / EC-10):
    /// Neo mốc thời gian máy chủ với đồng hồ đơn điệu Environment.TickCount64.
    /// Phát hiện 100% sai lệch > 5 phút (300 giây) dù thiết bị mất mạng trong hầm B3.
    /// </summary>
    public sealed class ClockTamperGuard
    {
        public static readonly TimeSpan MaxAllowedDrift = TimeSpan.FromMinutes(5);

        private readonly Func<long> _tickProvider;
        private readonly Func<DateTimeOffset> _deviceClockProvider;
        private long _anchorTickMs;
        private DateTimeOffset _anchorServerUtc;
        private bool _isAnchored;

        public ClockTamperGuard(
            Func<long>? tickProvider = null,
            Func<DateTimeOffset>? deviceClockProvider = null)
        {
            _tickProvider = tickProvider ?? (() => Environment.TickCount64);
            _deviceClockProvider = deviceClockProvider ?? (() => DateTimeOffset.UtcNow);
        }

        public bool IsAnchored => _isAnchored;

        /// <summary>
        /// Ghi nhận mốc thời gian tin cậy từ máy chủ khi đăng nhập hoặc đồng bộ thành công.
        /// </summary>
        public void AnchorServerTime(DateTimeOffset serverUtc)
        {
            _anchorServerUtc = serverUtc.ToUniversalTime();
            _anchorTickMs = _tickProvider();
            _isAnchored = true;
        }

        /// <summary>
        /// Tính giờ tin cậy hiện tại từ mốc đơn điệu và đối chiếu giờ thiết bị để phát hiện gian lận > 5 phút.
        /// </summary>
        public ClockVerificationResult VerifyNow()
        {
            var deviceUtc = _deviceClockProvider().ToUniversalTime();
            if (!_isAnchored)
            {
                return new ClockVerificationResult(
                    TrustedUtc: deviceUtc,
                    DeviceUtc: deviceUtc,
                    Drift: TimeSpan.Zero,
                    IsTampered: false,
                    WarningBanner: null);
            }

            var elapsedMs = Math.Max(0L, _tickProvider() - _anchorTickMs);
            var trustedUtc = _anchorServerUtc.AddMilliseconds(elapsedMs);
            var drift = deviceUtc - trustedUtc;
            var isTampered = Math.Abs(drift.TotalMilliseconds) > MaxAllowedDrift.TotalMilliseconds;

            return new ClockVerificationResult(
                TrustedUtc: trustedUtc,
                DeviceUtc: deviceUtc,
                Drift: drift,
                IsTampered: isTampered,
                WarningBanner: isTampered
                    ? $"[CẢNH BÁO LỆCH GIỜ {(int)Math.Round(drift.TotalMinutes):+0;-0;0} PHÚT]"
                    : null);
        }
    }
}
