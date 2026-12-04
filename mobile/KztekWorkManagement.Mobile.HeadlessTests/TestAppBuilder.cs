using Avalonia;
using Avalonia.Headless;

[assembly: AvaloniaTestApplication(typeof(KztekWorkManagement.Mobile.HeadlessTests.TestAppBuilder))]

namespace KztekWorkManagement.Mobile.HeadlessTests
{
    public class TestAppBuilder
    {
        public static AppBuilder BuildAvaloniaApp() =>
            AppBuilder.Configure<App>()
                .UseHeadless(new AvaloniaHeadlessPlatformOptions
                {
                    UseHeadlessDrawing = true
                });
    }
}
