using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.Linq;
using System.Windows.Input;
using KztekWorkManagement.Mobile.Common;

namespace KztekWorkManagement.Mobile.ViewModels
{
    public sealed record PortfolioProjectHealthItem(
        string ProjectId,
        string Key,
        string Name,
        string HealthStatus, // GREEN | AMBER | RED
        int HealthScore,
        int ProgressPercent,
        int OverdueTasks,
        int SlaBreaches,
        string SummaryNote)
    {
        public string HealthBadgeLabel => HealthStatus switch
        {
            "GREEN" => $"XANH • {HealthScore}",
            "AMBER" => $"CẢNH BÁO • {HealthScore}",
            _ => $"NGUY CẤP • {HealthScore}"
        };

        public string ProgressLabel => $"{ProgressPercent}% hoàn thành • {OverdueTasks} quá hạn • {SlaBreaches} lỗi SLA";
    }

    public sealed record PortfolioOkrDigestItem(
        string OkrId,
        string Quarter,
        string Title,
        int ProgressPercent,
        string StatusLabel);

    /// <summary>
    /// ViewModel cho Executive Portfolio View trên ứng dụng Native Avalonia (PLAN-11 A4):
    /// Hiển thị thẻ sức khỏe dự án GREEN / AMBER / RED và tiến độ OKRs rút gọn cho Ban Giám đốc.
    /// Hỗ trợ phím tắt Desktop/Windows chuẩn Rule R14: Ctrl+F, Ctrl+N, F5, Escape.
    /// </summary>
    public sealed class MobilePortfolioViewModel : ObservableObject
    {
        private readonly List<PortfolioProjectHealthItem> _allProjects = new();
        private string _searchQuery = string.Empty;
        private string _selectedHealthFilter = "ALL";
        private string _statusMessage = "Sẵn sàng theo dõi danh mục dự án.";
        private int _totalProjects;
        private int _greenCount;
        private int _amberCount;
        private int _redCount;

        public ObservableCollection<PortfolioProjectHealthItem> FilteredProjects { get; } = new();
        public ObservableCollection<PortfolioOkrDigestItem> OkrDigests { get; } = new();

        public event Action? QuickCreateRequested;
        public event Action? FocusSearchRequested;
        public event Action? RefreshRequested;

        public string SearchQuery
        {
            get => _searchQuery;
            set
            {
                if (SetProperty(ref _searchQuery, value))
                {
                    ApplyFilter();
                }
            }
        }

        public string SelectedHealthFilter
        {
            get => _selectedHealthFilter;
            set
            {
                if (SetProperty(ref _selectedHealthFilter, value))
                {
                    ApplyFilter();
                }
            }
        }

        public string StatusMessage
        {
            get => _statusMessage;
            set => SetProperty(ref _statusMessage, value);
        }

        public int TotalProjects
        {
            get => _totalProjects;
            private set => SetProperty(ref _totalProjects, value);
        }

        public int GreenCount
        {
            get => _greenCount;
            private set => SetProperty(ref _greenCount, value);
        }

        public int AmberCount
        {
            get => _amberCount;
            private set => SetProperty(ref _amberCount, value);
        }

        public int RedCount
        {
            get => _redCount;
            private set => SetProperty(ref _redCount, value);
        }

        public ICommand FilterHealthCommand { get; }
        public ICommand RefreshCommand { get; }
        public ICommand QuickCreateCommand { get; }
        public ICommand FocusSearchCommand { get; }
        public ICommand ResetFilterCommand { get; }

        public MobilePortfolioViewModel()
        {
            FilterHealthCommand = new RelayCommand<string>(h => SelectedHealthFilter = string.IsNullOrWhiteSpace(h) ? "ALL" : h.ToUpperInvariant());
            RefreshCommand = new RelayCommand(ExecuteRefresh);
            QuickCreateCommand = new RelayCommand(() => QuickCreateRequested?.Invoke());
            FocusSearchCommand = new RelayCommand(() => FocusSearchRequested?.Invoke());
            ResetFilterCommand = new RelayCommand(ResetFilters);

            LoadSampleExecutiveSnapshot();
        }

        public void LoadSnapshot(
            IEnumerable<PortfolioProjectHealthItem> projects,
            IEnumerable<PortfolioOkrDigestItem>? okrs = null)
        {
            _allProjects.Clear();
            _allProjects.AddRange(projects);

            TotalProjects = _allProjects.Count;
            GreenCount = _allProjects.Count(p => string.Equals(p.HealthStatus, "GREEN", StringComparison.OrdinalIgnoreCase));
            AmberCount = _allProjects.Count(p => string.Equals(p.HealthStatus, "AMBER", StringComparison.OrdinalIgnoreCase));
            RedCount = _allProjects.Count(p => string.Equals(p.HealthStatus, "RED", StringComparison.OrdinalIgnoreCase));

            if (okrs != null)
            {
                OkrDigests.Clear();
                foreach (var okr in okrs)
                {
                    OkrDigests.Add(okr);
                }
            }

            ApplyFilter();
            StatusMessage = $"Đã cập nhật {TotalProjects} dự án ({GreenCount} Xanh • {AmberCount} Cảnh báo • {RedCount} Nguy cấp).";
        }

        public void LoadSampleExecutiveSnapshot()
        {
            LoadSnapshot(
                new[]
                {
                    new PortfolioProjectHealthItem("p-1", "IPGS-V4", "Bãi Xe Thông Minh Vincom", "GREEN", 92, 88, 0, 0, "Đúng tiến độ bàn giao"),
                    new PortfolioProjectHealthItem("p-2", "ACS-B3", "Kiểm Soát Ra Vào Hầm B3", "AMBER", 68, 64, 3, 1, "Cần bổ sung kỹ sư lắp barie"),
                    new PortfolioProjectHealthItem("p-3", "CAM-AI", "Nhận Diện Biển Số Quốc Lộ", "RED", 41, 35, 7, 3, "Vượt SLA xử lý sự cố camera")
                },
                new[]
                {
                    new PortfolioOkrDigestItem("okr-1", "Q4/2026", "Tỷ lệ bàn giao đúng hạn >= 90%", 84, "ON_TRACK"),
                    new PortfolioOkrDigestItem("okr-2", "Q4/2026", "Giảm vi phạm SLA bảo trì xuống < 2%", 62, "AT_RISK")
                });
        }

        private void ExecuteRefresh()
        {
            ApplyFilter();
            StatusMessage = $"Đã làm mới danh mục lúc {DateTime.Now:HH:mm:ss}.";
            RefreshRequested?.Invoke();
        }

        private void ResetFilters()
        {
            SearchQuery = string.Empty;
            SelectedHealthFilter = "ALL";
            StatusMessage = "Đã đặt lại bộ lọc danh mục dự án.";
        }

        private void ApplyFilter()
        {
            var q = (SearchQuery ?? string.Empty).Trim();
            var health = (SelectedHealthFilter ?? "ALL").ToUpperInvariant();

            var matches = _allProjects.Where(p =>
            {
                var healthOk = health == "ALL" || string.Equals(p.HealthStatus, health, StringComparison.OrdinalIgnoreCase);
                var searchOk = string.IsNullOrEmpty(q) ||
                               p.Name.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                               p.Key.Contains(q, StringComparison.OrdinalIgnoreCase);
                return healthOk && searchOk;
            });

            FilteredProjects.Clear();
            foreach (var item in matches)
            {
                FilteredProjects.Add(item);
            }
        }
    }
}
