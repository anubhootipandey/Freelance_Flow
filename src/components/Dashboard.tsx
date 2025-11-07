import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { DollarSign, Users, FileText, TrendingUp, AlertCircle } from 'lucide-react';

interface DashboardStats {
  totalRevenue: number;
  paidInvoices: number;
  pendingAmount: number;
  overdueAmount: number;
  totalClients: number;
  totalInvoices: number;
  recentInvoices: Array<{
    id: string;
    invoice_number: string;
    client_name: string;
    total: number;
    status: string;
    due_date: string;
  }>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalRevenue: 0,
    paidInvoices: 0,
    pendingAmount: 0,
    overdueAmount: 0,
    totalClients: 0,
    totalInvoices: 0,
    recentInvoices: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [user]);

  const loadDashboardData = async () => {
    if (!user) return;

    try {
      const { data: invoices } = await supabase
        .from('invoices')
        .select('*, clients(name)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      const { data: clients } = await supabase
        .from('clients')
        .select('id')
        .eq('user_id', user.id);

      const paidInvoices = invoices?.filter(inv => inv.status === 'paid') || [];
      const sentInvoices = invoices?.filter(inv => inv.status === 'sent') || [];
      const overdueInvoices = invoices?.filter(inv => {
        if (inv.status === 'overdue') return true;
        if (inv.status === 'sent' && new Date(inv.due_date) < new Date()) return true;
        return false;
      }) || [];

      const totalRevenue = paidInvoices.reduce((sum, inv) => sum + Number(inv.total), 0);
      const pendingAmount = sentInvoices.reduce((sum, inv) => sum + Number(inv.total), 0);
      const overdueAmount = overdueInvoices.reduce((sum, inv) => sum + Number(inv.total), 0);

      const recentInvoices = invoices?.slice(0, 5).map(inv => ({
        id: inv.id,
        invoice_number: inv.invoice_number,
        client_name: (inv.clients as { name: string })?.name || 'Unknown',
        total: Number(inv.total),
        status: inv.status,
        due_date: inv.due_date,
      })) || [];

      setStats({
        totalRevenue,
        paidInvoices: paidInvoices.length,
        pendingAmount,
        overdueAmount,
        totalClients: clients?.length || 0,
        totalInvoices: invoices?.length || 0,
        recentInvoices,
      });
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'sent': return 'bg-blue-100 text-blue-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
        <p className="text-gray-600 mt-1">Overview of your freelance business</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-green-100 p-3 rounded-lg">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
            <TrendingUp className="w-5 h-5 text-green-500" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{formatCurrency(stats.totalRevenue)}</div>
          <p className="text-sm text-gray-600 mt-1">Total Revenue</p>
          <p className="text-xs text-green-600 mt-2">{stats.paidInvoices} paid invoices</p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-blue-100 p-3 rounded-lg">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">{formatCurrency(stats.pendingAmount)}</div>
          <p className="text-sm text-gray-600 mt-1">Pending Amount</p>
          <p className="text-xs text-blue-600 mt-2">{stats.totalInvoices} total invoices</p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-red-100 p-3 rounded-lg">
              <AlertCircle className="w-6 h-6 text-red-600" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">{formatCurrency(stats.overdueAmount)}</div>
          <p className="text-sm text-gray-600 mt-1">Overdue Amount</p>
          <p className="text-xs text-red-600 mt-2">Requires attention</p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-orange-100 p-3 rounded-lg">
              <Users className="w-6 h-6 text-orange-600" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">{stats.totalClients}</div>
          <p className="text-sm text-gray-600 mt-1">Total Clients</p>
          <p className="text-xs text-gray-500 mt-2">Active clients</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-6 border-b border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900">Recent Invoices</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Invoice</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {stats.recentInvoices.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    No invoices yet. Create your first invoice to get started!
                  </td>
                </tr>
              ) : (
                stats.recentInvoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {invoice.invoice_number}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {invoice.client_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                      {formatCurrency(invoice.total)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {new Date(invoice.due_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(invoice.status)}`}>
                        {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
