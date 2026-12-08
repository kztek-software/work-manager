using System;
using System.Collections.ObjectModel;
using System.Linq;
using System.Threading.Tasks;
using KztekWorkManagement.Mobile.Common;
using KztekWorkManagement.Mobile.Models;
using KztekWorkManagement.Mobile.Services;

namespace KztekWorkManagement.Mobile.ViewModels
{
    public class ProjectsViewModel : ViewModelBase
    {
        private readonly IProjectService _projectService;
        private readonly Action<Project> _onProjectSelected;
        private string _searchText = string.Empty;
        private Project? _selectedProject;

        public ObservableCollection<Project> Projects { get; } = new();
        public ObservableCollection<Project> FilteredProjects { get; } = new();

        public Project? SelectedProject { get => _selectedProject; set => SetProperty(ref _selectedProject, value); }

        public string SearchText
        {
            get => _searchText;
            set { if (SetProperty(ref _searchText, value)) ApplyFilter(); }
        }

        public RelayCommand RefreshCommand { get; }
        public RelayCommand<Project> SelectProjectCommand { get; }

        public ProjectsViewModel(IProjectService projectService, Action<Project> onProjectSelected)
        {
            _projectService = projectService;
            _onProjectSelected = onProjectSelected;
            RefreshCommand = new RelayCommand(async () => await LoadProjectsAsync());
            SelectProjectCommand = new RelayCommand<Project>(p => { if (p != null) _onProjectSelected(p); });
        }

        public override async Task InitializeAsync() => await LoadProjectsAsync();

        public async Task LoadProjectsAsync()
        {
            IsBusy = true;
            ErrorMessage = null;
            try
            {
                var list = await _projectService.GetProjectsAsync();
                Projects.Clear();
                foreach (var p in list) Projects.Add(p);
                ApplyFilter();
            }
            catch (Exception ex)
            {
                ErrorMessage = $"Lỗi tải danh sách dự án: {ex.Message}";
            }
            finally
            {
                IsBusy = false;
            }
        }

        private void ApplyFilter()
        {
            FilteredProjects.Clear();
            var q = SearchText.Trim().ToLowerInvariant();
            var matches = string.IsNullOrEmpty(q)
                ? Projects
                : Projects.Where(p => p.Name.ToLowerInvariant().Contains(q) || p.Key.ToLowerInvariant().Contains(q));
            foreach (var p in matches) FilteredProjects.Add(p);
        }
    }
}
