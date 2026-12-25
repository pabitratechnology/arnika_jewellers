import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Printer } from 'lucide-react';
import { api, formatINR } from '../services/api';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { InvoiceModal } from '../components/order/InvoiceModal';

const TABS = [
  { id: 'overview', label: 'Store Overview' },
  { id: 'orders', label: 'Store & Online Orders' },
  { id: 'inventory', label: 'Store Inventory' },
  { id: 'expenses', label: 'Expenses & Closing' },
];

export function StoreManagerDashboard() {
  const [tab, setTab] = useState('orders');
  const [invoiceOrderId, setInvoiceOrderId] = useState<string | null>(null);
  const [expense, setExpense] = useState({ category: 'hospitality', amount: 1500, description: '' });

  const { data: overview } = useQuery({
    queryKey: ['mgr-overview'],
    queryFn: async () => (await api.get('/analytics/overview')).data.data,
  });

  const { data: orders = [], refetch: refetchOrders } = useQuery<Array<{ id: string; orderNumber: string; customerName: string; customerEmail?: string; status: string; totalAmount: number; createdAt: string; items?: Array<{ id: string; productName: string; quantity: number }> }>>({
    queryKey: ['mgr-orders'],
    queryFn: async () => (await api.get('/orders')).data.data,
  });

  const { data: inventory = [] } = useQuery<Array<{ id: string; productName: string; sku: string; quantityAvailable: number; quantityReserved: number }>>({
    queryKey: ['mgr-inventory'],
    queryFn: async () => (await api.get('/inventory')).data.data,
  });

  const { data: expenses = [], refetch: refetchExp } = useQuery<Array<{ id: string; category: string; amount: number; description: string; expenseDate: string }>>({
    queryKey: ['mgr-expenses'],
    queryFn: async () => (await api.get('/store-expenses')).data.data,
  });

  const { data: stores = [] } = useQuery<Array<{ id: string; name: string }>>({
    queryKey: ['stores'],
    queryFn: async () => (await api.get('/stores')).data.data,
  });

  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);

  return (
    <DashboardLayout title="Boutique Manager Portal" roleLabel="Store Manager" tabs={TABS} activeTab={tab} onTabChange={setTab}>
      {tab === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
          <div className="bg-white border border-[#E8E7DF] p-6">
            <p className="text-xs uppercase text-[#75817C]">Store Revenue</p>
            <p className="font-serif text-3xl text-[#0B4A44] mt-2">{formatINR(overview?.totalRevenue || 0)}</p>
          </div>
          <div className="bg-white border border-[#E8E7DF] p-6">
            <p className="text-xs uppercase text-[#75817C]">Active Orders</p>
            <p className="font-serif text-3xl text-[#0B4A44] mt-2">{orders.length}</p>
          </div>
          <div className="bg-white border border-[#E8E7DF] p-6">
            <p className="text-xs uppercase text-[#75817C]">Store SKUs</p>
            <p className="font-serif text-3xl text-[#0B4A44] mt-2">{inventory.length}</p>
          </div>
          <div className="bg-white border border-[#E8E7DF] p-6">
            <p className="text-xs uppercase text-[#75817C]">Store Expenses</p>
            <p className="font-serif text-3xl text-[#0B4A44] mt-2">{formatINR(totalExpenses)}</p>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="bg-white border border-[#E8E7DF] p-6 overflow-x-auto">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-serif text-2xl text-[#0B4A44]">Orders ({orders.length})</h2>
          </div>
          {orders.length === 0 ? (
            <p className="text-xs text-[#7A7468]">No orders found.</p>
          ) : (
            <table className="w-full text-xs text-left min-w-[680px]">
              <thead>
                <tr className="border-b border-[#E8E7DF] text-[#75817C]">
                  <th className="py-2">Order #</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Print Bill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E7DF]">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 font-medium text-[#0B4A44]">{o.orderNumber}</td>
                    <td>
                      <p className="font-medium">{o.customerName}</p>
                      <p className="text-[10px] text-[#75817C]">{o.customerEmail}</p>
                    </td>
                    <td>{o.items?.map((i) => `${i.productName} ×${i.quantity}`).join(', ') || '—'}</td>
                    <td className="font-semibold">{formatINR(o.totalAmount)}</td>
                    <td>
                      <select
                        value={o.status}
                        onChange={async (e) => {
                          await api.patch(`/orders/${o.id}/status`, { status: e.target.value });
                          refetchOrders();
                        }}
                        className="border border-[#E8E7DF] p-1.5 text-xs"
                      >
                        {['pending', 'payment_pending', 'confirmed', 'processing', 'ready_for_packing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'].map((s) => (
                          <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <button onClick={() => setInvoiceOrderId(o.id)} className="btn-outline py-1 px-2.5 text-[10px] inline-flex items-center gap-1">
                        <Printer className="w-3 h-3" /> Bill
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'inventory' && (
        <div className="bg-white border border-[#E8E7DF] p-6 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead><tr className="border-b border-[#E8E7DF]"><th className="py-2">SKU</th><th>Product</th><th>Available</th><th>Reserved</th></tr></thead>
            <tbody className="divide-y divide-[#E8E7DF]">
              {inventory.map((i) => (
                <tr key={i.id}><td className="py-2">{i.sku}</td><td>{i.productName}</td><td>{i.quantityAvailable}</td><td>{i.quantityReserved}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'expenses' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.post('/store-expenses', { ...expense, storeId: stores[0]?.id });
              setExpense({ category: 'hospitality', amount: 1500, description: '' });
              refetchExp();
            }}
            className="bg-white border border-[#E8E7DF] p-6 space-y-3 text-xs"
          >
            <h3 className="font-serif text-2xl text-[#0B4A44]">Record Store Expense</h3>
            <select value={expense.category} onChange={(e) => setExpense({ ...expense, category: e.target.value })} className="w-full border border-[#E8E7DF] p-2">
              <option value="hospitality">Client Hospitality</option>
              <option value="utilities">Utilities</option>
              <option value="packaging">Luxury Packaging</option>
              <option value="security">Security</option>
            </select>
            <input type="number" required value={expense.amount} onChange={(e) => setExpense({ ...expense, amount: Number(e.target.value) })} className="w-full border border-[#E8E7DF] p-2" />
            <input placeholder="Description" value={expense.description} onChange={(e) => setExpense({ ...expense, description: e.target.value })} className="w-full border border-[#E8E7DF] p-2" />
            <button type="submit" className="btn-primary">Save Expense</button>
          </form>
          <div className="bg-white border border-[#E8E7DF] p-6 space-y-2 text-xs">
            <h3 className="font-serif text-2xl text-[#0B4A44] mb-2">Daily Expense Log</h3>
            {expenses.map((ex) => (
              <div key={ex.id} className="flex justify-between py-2 border-b border-[#E8E7DF]">
                <span>{ex.category} — {ex.description}</span>
                <strong>{formatINR(ex.amount)}</strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {invoiceOrderId && <InvoiceModal orderId={invoiceOrderId} onClose={() => setInvoiceOrderId(null)} />}
    </DashboardLayout>
  );
}
