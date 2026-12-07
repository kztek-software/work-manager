using System;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Input;
using KztekWorkManagement.Mobile.Common;
using KztekWorkManagement.Mobile.Services;

namespace KztekWorkManagement.Mobile.ViewModels
{
    /// <summary>
    /// ViewModel cho màn hình Quét QR Cấu Hình Máy Chủ LAN/Cloud (A4-FEAT-04):
    /// Tự động điền ServerUrl từ mã QR của trang /mobile và kiểm tra /api/health trong <= 2 giây.
    /// </summary>
    public sealed class QrServerOnboardingViewModel : ObservableObject
    {
        private readonly IQrServerOnboardingService _onboardingService;
        private string _rawQrPayload = string.Empty;
        private string _serverUrl = "http://192.168.1.50:3000";
        private string _organizationName = "KZTEK Work Server";
        private string _healthStatusMessage = "Quét mã QR từ trang /mobile hoặc nhập địa chỉ máy chủ LAN.";
        private bool _isHealthy;
        private bool _isChecking;
        private long _lastLatencyMs;

        public event Action<string>? ServerConfigured;
        public event Action? OnboardingCancelled;

        public string RawQrPayload
        {
            get => _rawQrPayload;
            set => SetProperty(ref _rawQrPayload, value);
        }

        public string ServerUrl
        {
            get => _serverUrl;
            set => SetProperty(ref _serverUrl, value);
        }

        public string OrganizationName
        {
            get => _organizationName;
            set => SetProperty(ref _organizationName, value);
        }

        public string HealthStatusMessage
        {
            get => _healthStatusMessage;
            set => SetProperty(ref _healthStatusMessage, value);
        }

        public bool IsHealthy
        {
            get => _isHealthy;
            private set => SetProperty(ref _isHealthy, value);
        }

        public bool IsChecking
        {
            get => _isChecking;
            private set => SetProperty(ref _isChecking, value);
        }

        public long LastLatencyMs
        {
            get => _lastLatencyMs;
            private set => SetProperty(ref _lastLatencyMs, value);
        }

        public ICommand ApplyQrPayloadCommand { get; }
        public ICommand CheckHealthCommand { get; }
        public ICommand SaveAndConnectCommand { get; }
        public ICommand CancelCommand { get; }

        public QrServerOnboardingViewModel(IQrServerOnboardingService? onboardingService = null)
        {
            _onboardingService = onboardingService ?? new QrServerOnboardingService();
            ApplyQrPayloadCommand = new RelayCommand(() => _ = ApplyQrPayloadAndCheckAsync(RawQrPayload));
            CheckHealthCommand = new RelayCommand(() => _ = CheckHealthAsync());
            SaveAndConnectCommand = new RelayCommand(SaveAndConnect);
            CancelCommand = new RelayCommand(() => OnboardingCancelled?.Invoke());
        }

        public async Task<bool> ApplyQrPayloadAndCheckAsync(string? qrPayload, CancellationToken ct = default)
        {
            var parsed = _onboardingService.ParseOnboardingPayload(qrPayload);
            if (!parsed.IsValid)
            {
                IsHealthy = false;
                HealthStatusMessage = parsed.ErrorMessage ?? "Mã QR cấu hình máy chủ không hợp lệ.";
                return false;
            }

            ServerUrl = parsed.ServerUrl;
            OrganizationName = parsed.OrganizationName;
            return await CheckHealthAsync(ct).ConfigureAwait(false);
        }

        public async Task<bool> CheckHealthAsync(CancellationToken ct = default)
        {
            IsChecking = true;
            HealthStatusMessage = "Đang kiểm tra /api/health (giới hạn 2 giây)...";
            try
            {
                var res = await _onboardingService.CheckHealthAsync(ServerUrl, ct).ConfigureAwait(false);
                IsHealthy = res.IsHealthy;
                LastLatencyMs = res.LatencyMs;
                HealthStatusMessage = res.Message;
                return res.IsHealthy;
            }
            finally
            {
                IsChecking = false;
            }
        }

        public void SaveAndConnect()
        {
            var parsed = _onboardingService.ParseOnboardingPayload(ServerUrl);
            if (!parsed.IsValid)
            {
                IsHealthy = false;
                HealthStatusMessage = parsed.ErrorMessage ?? "Địa chỉ máy chủ không hợp lệ.";
                return;
            }

            ServerUrl = parsed.ServerUrl;
            ServerConfigured?.Invoke(ServerUrl);
        }
    }
}
