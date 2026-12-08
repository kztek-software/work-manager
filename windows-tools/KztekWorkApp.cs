using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Windows.Forms;
using KztekComponent.Controls;

[assembly: AssemblyTitle("KZTEK Work Management Launcher")]
[assembly: AssemblyProduct("KZTEK Work Management Standalone Desktop Client")]
[assembly: AssemblyCompany("KZTEK Corporation")]
[assembly: AssemblyVersion("3.0.0.0")]
[assembly: AssemblyFileVersion("3.0.0.0")]

namespace Kztek.WorkManagement
{
    public sealed class ServerConfig
    {
        public string ServerUrl { get; set; } = "http://localhost:3000";
        public bool AutoLaunchDesktop { get; set; } = true;
        public string LastCheckedAt { get; set; } = string.Empty;
    }

    public static class ServerConfigStore
    {
        public static string ConfigDirectory =>
            Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
                "KztekWork"
            );

        public static string ConfigFilePath => Path.Combine(ConfigDirectory, "config.json");

        public static bool TryNormalizeServerUrl(string rawUrl, out string normalized)
        {
            normalized = string.Empty;
            if (string.IsNullOrWhiteSpace(rawUrl))
            {
                return false;
            }

            string candidate = rawUrl.Trim().TrimEnd('/');
            if (!Uri.TryCreate(candidate, UriKind.Absolute, out Uri uri))
            {
                return false;
            }

            string scheme = uri.Scheme.ToLowerInvariant();
            if (scheme != "http" && scheme != "https")
            {
                return false;
            }

            normalized = uri.GetLeftPart(UriPartial.Authority);
            return !string.IsNullOrEmpty(normalized);
        }

        public static ServerConfig Load()
        {
            var config = new ServerConfig();
            try
            {
                if (!File.Exists(ConfigFilePath))
                {
                    return config;
                }

                string json = File.ReadAllText(ConfigFilePath, Encoding.UTF8);
                Match urlMatch = Regex.Match(json, "\"serverUrl\"\\s*:\\s*\"([^\"]+)\"", RegexOptions.IgnoreCase);
                if (urlMatch.Success && TryNormalizeServerUrl(urlMatch.Groups[1].Value, out string safeUrl))
                {
                    config.ServerUrl = safeUrl;
                }

                Match autoMatch = Regex.Match(json, "\"autoLaunchDesktop\"\\s*:\\s*(true|false)", RegexOptions.IgnoreCase);
                if (autoMatch.Success)
                {
                    config.AutoLaunchDesktop = string.Equals(autoMatch.Groups[1].Value, "true", StringComparison.OrdinalIgnoreCase);
                }

                Match checkedMatch = Regex.Match(json, "\"lastCheckedAt\"\\s*:\\s*\"([^\"]*)\"", RegexOptions.IgnoreCase);
                if (checkedMatch.Success)
                {
                    config.LastCheckedAt = checkedMatch.Groups[1].Value;
                }
            }
            catch
            {
                // Fallback ve cau hinh mac dinh an toan
            }

            return config;
        }

        public static void Save(ServerConfig config)
        {
            if (config == null || !TryNormalizeServerUrl(config.ServerUrl, out string safeUrl))
            {
                throw new ArgumentException("Địa chỉ máy chủ phải dùng giao thức http:// hoặc https:// hợp lệ.");
            }

            Directory.CreateDirectory(ConfigDirectory);
            string escapedUrl = safeUrl.Replace("\\", "\\\\").Replace("\"", "\\\"");
            string escapedChecked = (config.LastCheckedAt ?? string.Empty).Replace("\"", "\\\"");
            string payload =
                "{\n" +
                $"  \"serverUrl\": \"{escapedUrl}\",\n" +
                $"  \"autoLaunchDesktop\": {(config.AutoLaunchDesktop ? "true" : "false")},\n" +
                $"  \"lastCheckedAt\": \"{escapedChecked}\"\n" +
                "}\n";

            File.WriteAllText(ConfigFilePath, payload, Encoding.UTF8);
        }

        public static bool CheckServerHealth(string serverUrl, out string statusMessage)
        {
            if (!TryNormalizeServerUrl(serverUrl, out string safeUrl))
            {
                statusMessage = "URL máy chủ không hợp lệ (chỉ hỗ trợ http:// hoặc https://).";
                return false;
            }

            try
            {
                var req = (HttpWebRequest)WebRequest.Create(safeUrl + "/api/health");
                req.Method = "GET";
                req.Timeout = 4000;
                req.ReadWriteTimeout = 4000;
                using (var resp = (HttpWebResponse)req.GetResponse())
                {
                    if (resp.StatusCode == HttpStatusCode.OK)
                    {
                        statusMessage = $"Kết nối thành công tới {safeUrl}/api/health (HTTP 200).";
                        return true;
                    }
                    statusMessage = $"Máy chủ phản hồi mã {(int)resp.StatusCode}.";
                    return false;
                }
            }
            catch (Exception ex)
            {
                statusMessage = $"Không thể kết nối tới {safeUrl}/api/health: {ex.Message}";
                return false;
            }
        }
    }

    /// <summary>
    /// Hộp thoại cấu hình kết nối máy chủ KZTEK Work chuẩn WinForms KztekComponent (Rule R9 & Rule R14.1–R14.2).
    /// </summary>
    public sealed class ServerConfigForm : Form
    {
        private readonly KzPanel _headerPanel;
        private readonly KzLabel _titleLabel;
        private readonly KzLabel _subtitleLabel;
        private readonly KzLabel _urlLabel;
        private readonly KzTextBox _urlTextBox;
        private readonly KzBadge _healthBadge;
        private readonly KzButton _checkHealthButton;
        private readonly KzButton _saveAndLaunchButton;
        private readonly KzButton _cancelButton;

        public ServerConfig SelectedConfig { get; private set; }

        public ServerConfigForm(ServerConfig currentConfig)
        {
            SelectedConfig = currentConfig ?? new ServerConfig();

            Text = "KZTEK Work — Cấu hình Máy chủ (LAN / Cloud)";
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            MinimizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            ClientSize = new Size(560, 260);
            BackColor = Color.FromArgb(248, 250, 252);
            KeyPreview = true;

            _headerPanel = new KzPanel
            {
                Dock = DockStyle.Top,
                Height = 68,
                Padding = new Padding(20, 12, 20, 12),
                BackColor = Color.FromArgb(15, 23, 42),
            };

            _titleLabel = new KzLabel
            {
                Text = "Cấu hình Kết nối Máy chủ KZTEK Work",
                ForeColor = Color.White,
                Font = new Font("Segoe UI", 12F, FontStyle.Bold),
                AutoSize = true,
                Location = new Point(20, 12),
            };

            _subtitleLabel = new KzLabel
            {
                Text = "Lưu tại %APPDATA%\\KztekWork\\config.json • Không yêu cầu Node.js cục bộ",
                ForeColor = Color.FromArgb(148, 163, 184),
                Font = new Font("Segoe UI", 8.5F, FontStyle.Regular),
                AutoSize = true,
                Location = new Point(20, 38),
            };

            _headerPanel.Controls.Add(_titleLabel);
            _headerPanel.Controls.Add(_subtitleLabel);

            // Bố cục TableLayoutPanel căn giữa dọc chuẩn Rule R14.1
            var layout = new TableLayoutPanel
            {
                Dock = DockStyle.Fill,
                ColumnCount = 2,
                RowCount = 3,
                Padding = new Padding(20, 18, 20, 16),
            };
            layout.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 140F));
            layout.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100F));
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 42F));
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 42F));
            layout.RowStyles.Add(new RowStyle(SizeType.Percent, 100F));

            _urlLabel = new KzLabel
            {
                Text = "Địa chỉ ServerUrl:",
                Font = new Font("Segoe UI", 9.5F, FontStyle.Bold),
                ForeColor = Color.FromArgb(30, 41, 59),
                Anchor = AnchorStyles.Left,
                AutoSize = true,
            };

            _urlTextBox = new KzTextBox
            {
                Text = SelectedConfig.ServerUrl,
                Anchor = AnchorStyles.Left | AnchorStyles.Right,
                Height = 32,
                Font = new Font("Segoe UI", 10F, FontStyle.Regular),
            };

            _healthBadge = new KzBadge
            {
                Text = "Chưa kiểm tra /api/health (Nhấn F5)",
                Anchor = AnchorStyles.Left | AnchorStyles.Right,
                AutoSize = true,
                ForeColor = Color.FromArgb(71, 85, 105),
            };

            var actionFlow = new FlowLayoutPanel
            {
                Dock = DockStyle.Bottom,
                FlowDirection = FlowDirection.RightToLeft,
                Height = 44,
                Padding = new Padding(0, 4, 0, 0),
                WrapContents = false,
            };

            _saveAndLaunchButton = new KzButton
            {
                Text = "Lưu & Kết nối (Enter)",
                Width = 170,
                Height = 36,
            };
            _saveAndLaunchButton.Click += OnSaveAndLaunchClick;

            _checkHealthButton = new KzButton
            {
                Text = "Kiểm tra /api/health (F5)",
                Width = 176,
                Height = 36,
            };
            _checkHealthButton.Click += OnCheckHealthClick;

            _cancelButton = new KzButton
            {
                Text = "Đóng (Esc)",
                Width = 104,
                Height = 36,
            };
            _cancelButton.Click += (s, e) =>
            {
                DialogResult = DialogResult.Cancel;
                Close();
            };

            actionFlow.Controls.Add(_saveAndLaunchButton);
            actionFlow.Controls.Add(_checkHealthButton);
            actionFlow.Controls.Add(_cancelButton);

            layout.Controls.Add(_urlLabel, 0, 0);
            layout.Controls.Add(_urlTextBox, 1, 0);
            layout.Controls.Add(_healthBadge, 1, 1);
            layout.SetColumnSpan(actionFlow, 2);
            layout.Controls.Add(actionFlow, 0, 2);

            Controls.Add(layout);
            Controls.Add(_headerPanel);

            // Phím tắt chuẩn Rule R14.2: Enter (Lưu), Esc (Đóng), F5 (Kiểm tra sức khỏe)
            AcceptButton = _saveAndLaunchButton;
            CancelButton = _cancelButton;
            KeyDown += OnFormKeyDown;
        }

        private void OnFormKeyDown(object sender, KeyEventArgs e)
        {
            if (e.KeyCode == Keys.F5)
            {
                e.Handled = true;
                RunHealthCheck();
            }
        }

        private void OnCheckHealthClick(object sender, EventArgs e)
        {
            RunHealthCheck();
        }

        private bool RunHealthCheck()
        {
            bool healthy = ServerConfigStore.CheckServerHealth(_urlTextBox.Text, out string message);
            _healthBadge.Text = message;
            _healthBadge.ForeColor = healthy
                ? Color.FromArgb(5, 150, 105)
                : Color.FromArgb(220, 38, 38);
            return healthy;
        }

        private void OnSaveAndLaunchClick(object sender, EventArgs e)
        {
            if (!ServerConfigStore.TryNormalizeServerUrl(_urlTextBox.Text, out string safeUrl))
            {
                _healthBadge.Text = "URL không hợp lệ. Vui lòng nhập dạng http://192.168.1.10:3000 hoặc https://work.kztek.net";
                _healthBadge.ForeColor = Color.FromArgb(220, 38, 38);
                return;
            }

            SelectedConfig.ServerUrl = safeUrl;
            SelectedConfig.LastCheckedAt = DateTime.UtcNow.ToString("O");
            ServerConfigStore.Save(SelectedConfig);
            DialogResult = DialogResult.OK;
            Close();
        }
    }

    static class Program
    {
        private static Mutex appMutex;
        private const string MutexName = "Global\\KZTEK_Work_Management_App_Mutex_2026";

        [DllImport("user32.dll")]
        private static extern bool SetForegroundWindow(IntPtr hWnd);

        [DllImport("user32.dll")]
        private static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

        [DllImport("user32.dll")]
        private static extern IntPtr FindWindow(string lpClassName, string lpWindowName);

        [STAThread]
        static void Main(string[] args)
        {
            bool createdNew;
            appMutex = new Mutex(true, MutexName, out createdNew);

            if (!createdNew)
            {
                IntPtr hWnd = FindWindow(null, "KZTEK Work — Nền tảng Điều hành & Quản lý Công việc");
                if (hWnd == IntPtr.Zero)
                {
                    hWnd = FindWindow(null, "KZTEK Work Management");
                }
                if (hWnd != IntPtr.Zero)
                {
                    ShowWindow(hWnd, 9); // SW_RESTORE
                    SetForegroundWindow(hWnd);
                }
                return;
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            bool forceConfigDialog = args != null && Array.Exists(
                args,
                a => string.Equals(a, "--config", StringComparison.OrdinalIgnoreCase)
            );

            ServerConfig config = ServerConfigStore.Load();
            bool serverHealthy = !forceConfigDialog && ServerConfigStore.CheckServerHealth(config.ServerUrl, out _);

            if (forceConfigDialog || !serverHealthy)
            {
                using (var form = new ServerConfigForm(config))
                {
                    if (form.ShowDialog() != DialogResult.OK)
                    {
                        return;
                    }
                    config = form.SelectedConfig;
                }
            }

            LaunchStandaloneDesktopClient(config.ServerUrl);
        }

        /// <summary>
        /// Khởi chạy bản đóng gói độc lập KZTEK Work.exe (NSIS/MSI) hoặc Edge/Chrome --app.
        /// Tuyệt đối không phụ thuộc Node.js hay thư mục mã nguồn cục bộ.
        /// </summary>
        private static void LaunchStandaloneDesktopClient(string serverUrl)
        {
            if (!ServerConfigStore.TryNormalizeServerUrl(serverUrl, out string safeUrl))
            {
                return;
            }

            string[] candidateDesktopExes =
            {
                Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "KZTEK Work.exe"),
                Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "Programs",
                    "kztek-work-desktop",
                    "KZTEK Work.exe"
                ),
                Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
                    "KZTEK Work",
                    "KZTEK Work.exe"
                ),
            };

            foreach (string exePath in candidateDesktopExes)
            {
                if (File.Exists(exePath))
                {
                    var psi = new ProcessStartInfo
                    {
                        FileName = exePath,
                        UseShellExecute = false,
                        WindowStyle = ProcessWindowStyle.Normal,
                    };
                    psi.EnvironmentVariables["KZTEK_SERVER_URL"] = safeUrl;
                    Process.Start(psi);
                    return;
                }
            }

            // Fallback: Mở chế độ ứng dụng độc lập qua Microsoft Edge / Google Chrome
            string[] browsers =
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Google", "Chrome", "Application", "chrome.exe"),
            };

            foreach (string browser in browsers)
            {
                if (File.Exists(browser))
                {
                    Process.Start(new ProcessStartInfo
                    {
                        FileName = browser,
                        Arguments = $"--app=\"{safeUrl}\"",
                        UseShellExecute = false,
                    });
                    return;
                }
            }

            Process.Start(new ProcessStartInfo
            {
                FileName = safeUrl,
                UseShellExecute = true,
            });
        }
    }
}
