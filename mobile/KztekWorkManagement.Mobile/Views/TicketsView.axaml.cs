using Avalonia.Controls;
using Avalonia.Input;
using Avalonia.Interactivity;
using KztekWorkManagement.Mobile.Common;
using KztekWorkManagement.Mobile.Models;
using KztekWorkManagement.Mobile.ViewModels;

namespace KztekWorkManagement.Mobile.Views
{
    public partial class TicketsView : UserControl
    {
        public TicketsView()
        {
            InitializeComponent();
        }

        public void OnTicketsListBoxDoubleTapped(object? sender, TappedEventArgs e)
        {
            if (ListBoxItemResolver.IsInteractiveChildTap(e))
            {
                return;
            }

            var listBox = this.FindControl<ListBox>("PART_TicketsListBox") ?? sender as ListBox;
            var ticket = ListBoxItemResolver.ResolveItem<CustomerTicket>(sender, e, listBox);
            if (ticket != null && DataContext is TicketsViewModel vm)
            {
                e.Handled = true;
                vm.SelectTicketCommand.Execute(ticket);
            }
        }

        public void OnTicketsListBoxKeyDown(object? sender, KeyEventArgs e)
        {
            if (e.Key != Key.Enter)
            {
                return;
            }

            var listBox = this.FindControl<ListBox>("PART_TicketsListBox") ?? sender as ListBox;
            var ticket = ListBoxItemResolver.ResolveItem<CustomerTicket>(sender, e, listBox);
            if (ticket != null && DataContext is TicketsViewModel vm)
            {
                e.Handled = true;
                vm.SelectTicketCommand.Execute(ticket);
            }
        }
    }
}
