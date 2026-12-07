using KztekWorkManagement.Mobile.Services;

namespace KztekWorkManagement.Mobile.iOS
{
    /// <summary>
    /// Điểm vào nền tảng iOS (tự kích hoạt AvaloniaAppDelegate khi biên dịch với -p:EnableMobileWorkloads=true).
    /// </summary>
    public static class IosPlatformHost
    {
        public const string TargetPlatform = "iOS";
        public static ISecureTokenStore CreateTokenStore() => new InMemorySecureTokenStore();
    }
}
