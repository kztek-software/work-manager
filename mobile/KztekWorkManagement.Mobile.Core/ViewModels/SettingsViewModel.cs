using System;
using System.Threading.Tasks;
using Avalonia;
using Avalonia.Styling;
using KztekWorkManagement.Mobile.Common;
using KztekWorkManagement.Mobile.Models;
using KztekWorkManagement.Mobile.Services;

namespace KztekWorkManagement.Mobile.ViewModels
{
    public class SettingsViewModel : ViewModelBase
    {
        private readonly IAuthService _authService;
        private readonly IApiService _apiService;
        private readonly Action _onLogout;

        private string _serverUrl;
        private User? _currentUser;
        private string _statusMessage = string.Empty;
        private bool _isDarkMode;

        public User? CurrentUser { get => _currentUser; set => SetProperty(ref _currentUser, value); }
        public string ServerUrl { get => _serverUrl; set => SetProperty(ref _serverUrl, value); }
        public string StatusMessage { get => _statusMessage; set => SetProperty(ref _statusMessage, value); }

        public bool IsDarkMode
        {
            get => _isDarkMode;
            set
            {
                if (SetProperty(ref _isDarkMode, value) && Application.Current != null)
                {
                    Application.Current.RequestedThemeVariant = value ? ThemeVariant.Dark : ThemeVariant.Light;
                }
            }
        }

        public RelayCommand SaveServerUrlCommand { get; }
        public RelayCommand ToggleThemeCommand { get; }
        public RelayCommand LogoutCommand { get; }

        public SettingsViewModel(IAuthService authService, IApiService apiService, Action onLogout)
        {
            _authService = authService;
            _apiService = apiService;
            _onLogout = onLogout;

            _serverUrl = _apiService.BaseUrl;
            _currentUser = _authService.CurrentUser;
            _isDarkMode = Application.Current?.RequestedThemeVariant == ThemeVariant.Dark;

            SaveServerUrlCommand = new RelayCommand(() =>
            {
                _apiService.BaseUrl = ServerUrl;
                StatusMessage = "Đã lưu địa chỉ máy chủ thành công!";
            });
            ToggleThemeCommand = new RelayCommand(() => IsDarkMode = !IsDarkMode);
            LogoutCommand = new RelayCommand(() =>
            {
                _authService.Logout();
                _onLogout();
            });
        }

        public override Task InitializeAsync()
        {
            CurrentUser = _authService.CurrentUser;
            ServerUrl = _apiService.BaseUrl;
            return Task.CompletedTask;
        }
    }
}
