using System;
using System.Collections.ObjectModel;
using System.Threading.Tasks;
using KztekWorkManagement.Mobile.Common;
using KztekWorkManagement.Mobile.Models;
using KztekWorkManagement.Mobile.Services;

namespace KztekWorkManagement.Mobile.ViewModels
{
    public class TicketsViewModel : ViewModelBase
    {
        private readonly ITicketService _ticketService;
        private CustomerTicket? _selectedTicket;
        private string _selectedStatus = "ALL";
        private string _searchKeyword = string.Empty;

        public CustomerTicket? SelectedTicket { get => _selectedTicket; set => SetProperty(ref _selectedTicket, value); }

        public string SelectedStatus
        {
            get => _selectedStatus;
            set { if (SetProperty(ref _selectedStatus, value)) _ = LoadTicketsAsync(); }
        }

        public string SearchKeyword
        {
            get => _searchKeyword;
            set { if (SetProperty(ref _searchKeyword, value)) _ = LoadTicketsAsync(); }
        }

        public ObservableCollection<CustomerTicket> Tickets { get; } = new();

        public RelayCommand RefreshCommand { get; }
        public RelayCommand<CustomerTicket> SelectTicketCommand { get; }
        public RelayCommand<CustomerTicket> ResolveTicketCommand { get; }

        public TicketsViewModel(ITicketService ticketService)
        {
            _ticketService = ticketService;
            RefreshCommand = new RelayCommand(async () => await LoadTicketsAsync());
            SelectTicketCommand = new RelayCommand<CustomerTicket>(t => { if (t != null) SelectedTicket = t; });
            ResolveTicketCommand = new RelayCommand<CustomerTicket>(async t =>
            {
                if (t != null)
                {
                    var ok = await _ticketService.UpdateTicketStatusAsync(t.Id, "RESOLVED", "Xử lý thành công từ Mobile App");
                    if (ok)
                    {
                        t.Status = "RESOLVED";
                        await LoadTicketsAsync();
                    }
                }
            });
        }

        public override async Task InitializeAsync() => await LoadTicketsAsync();

        public async Task LoadTicketsAsync()
        {
            IsBusy = true;
            ErrorMessage = null;
            try
            {
                var list = await _ticketService.GetTicketsAsync(SelectedStatus, null, SearchKeyword);
                Tickets.Clear();
                foreach (var t in list) Tickets.Add(t);
            }
            catch (Exception ex)
            {
                ErrorMessage = $"Lỗi tải phiếu sự cố: {ex.Message}";
            }
            finally
            {
                IsBusy = false;
            }
        }
    }
}
