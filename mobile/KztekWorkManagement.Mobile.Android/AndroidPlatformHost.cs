using KztekWorkManagement.Mobile.Services;

namespace KztekWorkManagement.Mobile.Android
{
    /// <summary>
    /// Điểm vào nền tảng Android (tự kích hoạt AvaloniaMainActivity khi biên dịch với -p:EnableMobileWorkloads=true).
    /// </summary>
    public static class AndroidPlatformHost
    {
        public const string TargetPlatform = "Android";
        public static ISecureTokenStore CreateTokenStore() => new InMemorySecureTokenStore();
    }
}
