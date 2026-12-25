import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Printer, Shield, Users, ExternalLink } from 'lucide-react';
import { api, formatINR } from '../services/api';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { useAuthStore } from '../store/useAuthStore';
import { InvoiceModal } from '../components/order/InvoiceModal';

export function AdminDashboard() {
  const user = useAuthStore((s) => s.user);
  const isSuperAdmin = user?.roles.includes('super_admin');

  const TABS = [
    { id: 'overview', label: 'Executive Overview' },
    ...(isSuperAdmin ? [{ id: 'users', label: 'Users, Roles & Access' }] : []),
    { id: 'products', label: 'Products & Gold Rates' },
    { id: 'orders', label: 'Orders Lifecycle' },
    { id: 'returns', label: 'Cancellations & Refunds' },
    { id: 'operations', label: 'Stores, Vault & Delivery' },
    { id: 'marketing', label: 'Coupons & Customer CRM' },
    { id: 'cms', label: 'CMS & Settings' },
    ...(isSuperAdmin ? [{ id: 'system', label: 'Audit Logs & Backups' }] : []),
  ];

  const [tab, setTab] = useState('overview');
  const [invoiceOrderId, setInvoiceOrderId] = useState<string | null>(null);
  const [rateForm, setRateForm] = useState({ metalType: 'Gold', purity: '22K', ratePerGram: 7200 });
  const [prodForm, setProdForm] = useState({ name: '', slug: '', sku: '', categoryId: '', description: '', mainImageUrl: '', sellingPrice: 55000, mrp: 60000, goldWeightGrams: 5.5, purity: '22K' });
  const [couponForm, setCouponForm] = useState({ code: '', discountType: 'percent', discountValue: 10, minOrderAmount: 20000 });
  const [staffForm, setStaffForm] = useState({ fullName: '', email: '', phone: '', password: '', roleSlug: 'employee' });
  const [selectedRoleId, setSelectedRoleId] = useState('');

  const { data: overview } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => (await api.get('/analytics/overview')).data.data,
  });

  const { data: allUsers = [], refetch: refetchUsers } = useQuery<Array<{ id: string; fullName: string; email: string; phone?: string; isActive: boolean; isEmailVerified: boolean; roles: string[]; roleNames: string[]; createdAt: string }>>({
    queryKey: ['superadmin-users'],
    enabled: !!isSuperAdmin,
    queryFn: async () => (await api.get('/admin/users')).data.data,
  });

  const { data: rbacData, refetch: refetchRbac } = useQuery<{
    roles: Array<{ id: string; name: string; slug: string; description?: string; permissionIds: string[] }>;
    permissions: Array<{ id: string; code: string; module: string; description?: string }>;
  }>({
    queryKey: ['superadmin-rbac'],
    enabled: !!isSuperAdmin,
    queryFn: async () => (await api.get('/roles')).data.data,
  });

  const { data: products = [], refetch: refetchProds } = useQuery<Array<{ id: string; name: string; sku: string; purity: string; sellingPrice: number; stockQuantity: number }>>({
    queryKey: ['admin-products'],
    queryFn: async () => (await api.get('/products?limit=50')).data.data,
  });

  const { data: categories = [] } = useQuery<Array<{ id: string; name: string }>>({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  const { data: goldRates = [], refetch: refetchRates } = useQuery<Array<{ id: string; metalType: string; purity: string; ratePerGram: number; effectiveDate: string }>>({
    queryKey: ['gold-rates'],
    queryFn: async () => (await api.get('/gold-rates')).data.data,
  });

  const { data: orders = [], refetch: refetchOrders } = useQuery<Array<{ id: string; orderNumber: string; customerName: string; customerEmail?: string; status: string; totalAmount: number; createdAt: string }>>({
    queryKey: ['admin-orders'],
    queryFn: async () => (await api.get('/orders')).data.data,
  });

  const { data: cancellations = [], refetch: refetchCancels } = useQuery<Array<{ id: string; orderId: string; reason: string; status: string }>>({
    queryKey: ['admin-cancellations'],
    queryFn: async () => (await api.get('/cancellations')).data.data,
  });

  const { data: returns = [], refetch: refetchReturns } = useQuery<Array<{ id: string; orderId: string; reason: string; status: string }>>({
    queryKey: ['admin-returns'],
    queryFn: async () => (await api.get('/returns')).data.data,
  });

  const { data: refunds = [], refetch: refetchRefunds } = useQuery<Array<{ id: string; orderId: string; amount: number; status: string }>>({
    queryKey: ['admin-refunds'],
    queryFn: async () => (await api.get('/refunds')).data.data,
  });

  const { data: stores = [] } = useQuery<Array<{ id: string; name: string; code: string; city: string; phone: string }>>({
    queryKey: ['stores'],
    queryFn: async () => (await api.get('/stores')).data.data,
  });

  const { data: inventory = [], refetch: refetchInv } = useQuery<Array<{ id: string; productName: string; sku: string; locationType: string; quantityAvailable: number; quantityReserved: number }>>({
    queryKey: ['admin-inventory'],
    queryFn: async () => (await api.get('/inventory')).data.data,
  });

  const { data: deliveries = [] } = useQuery<Array<{ id: string; status: string; order?: { orderNumber: string; totalAmount: number } }>>({
    queryKey: ['admin-deliveries'],
    queryFn: async () => (await api.get('/delivery/assignments')).data.data,
  });

  const { data: coupons = [], refetch: refetchCoupons } = useQuery<Array<{ id: string; code: string; discountType: string; discountValue: number; usedCount: number }>>({
    queryKey: ['admin-coupons'],
    queryFn: async () => (await api.get('/coupons')).data.data,
  });

  const { data: customers = [] } = useQuery<Array<{ id: string; fullName: string; email: string; phone?: string; isEmailVerified?: boolean; city?: string; orderCount?: number; segment: string; lifetimeValue: number }>>({
    queryKey: ['admin-customers'],
    queryFn: async () => (await api.get('/customers')).data.data,
  });

  const { data: cmsData, refetch: refetchCms } = useQuery({
    queryKey: ['homepage-cms'],
    queryFn: async () => (await api.get('/cms/homepage')).data.data,
  });

  const { data: settingsList = [], refetch: refetchSettings } = useQuery<Array<{ id: string; key: string; value: string; group: string }>>({
    queryKey: ['admin-settings'],
    enabled: !!isSuperAdmin,
    queryFn: async () => (await api.get('/settings')).data.data,
  });

  const { data: auditLogs = [] } = useQuery<Array<{ id: string; action: string; entityType: string; entityId?: string; createdAt: string }>>({
    queryKey: ['audit-logs'],
    enabled: !!isSuperAdmin,
    queryFn: async () => (await api.get('/audit-logs')).data.data,
  });

  const chartData = Object.entries(overview?.statusCounts || {}).map(([name, count]) => ({ name: name.replace(/_/g, ' '), count }));
  const activeRole = rbacData?.roles.find((r) => r.id === selectedRoleId) || rbacData?.roles[0];

  return (
    <DashboardLayout
      title={isSuperAdmin ? 'Super Admin Command Center' : 'Admin Operations'}
      roleLabel={isSuperAdmin ? 'Super Administrator' : 'Administrator'}
      tabs={TABS}
      activeTab={tab}
      onTabChange={setTab}
    >
      {/* Super Admin Cross-Panel Quick Access Bar */}
      {isSuperAdmin && (
        <div className="mb-6 bg-white border border-[#E8E7DF] p-3 flex flex-wrap items-center justify-between gap-3 text-[11px]">
          <span className="uppercase tracking-[0.18em] text-[#B99A62] font-semibold flex items-center gap-1.5">
            <Shield className="w-4 h-4" /> All Operational Panels:
          </span>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Store Manager', to: '/manager' },
              { label: 'Employee', to: '/employee' },
              { label: 'Warehouse', to: '/warehouse' },
              { label: 'Delivery', to: '/delivery' },
              { label: 'Customer', to: '/customer' },
            ].map((p) => (
              <Link key={p.to} to={p.to} className="px-3 py-1.5 border border-[#0B4A44]/25 text-[#0B4A44] hover:bg-[#0B4A44] hover:text-white transition-colors inline-flex items-center gap-1">
                {p.label} <ExternalLink className="w-3 h-3" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ['Total Revenue', formatINR(overview?.totalRevenue || 0)],
              ['Monthly Sales', formatINR(overview?.monthlySales || 0)],
              ['Total Orders', overview?.totalOrders || 0],
              ['Pending Orders', overview?.pendingOrders || 0],
              ['Active Products', overview?.activeProducts || 0],
              ['Low / Out Stock', `${overview?.lowStockCount || 0} / ${overview?.outOfStockCount || 0}`],
              ['Total Users', isSuperAdmin ? allUsers.length : overview?.totalCustomers || 0],
              ['Cancelled / Returned', `${overview?.cancelledOrders || 0} / ${overview?.returnedOrders || 0}`],
            ].map(([label, val]) => (
              <div key={String(label)} className="bg-white border border-[#E8E7DF] p-5">
                <p className="text-[11px] uppercase tracking-wider text-[#75817C]">{label}</p>
                <p className="font-serif text-3xl text-[#0B4A44] mt-1">{val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#E8E7DF] p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-serif text-2xl text-[#0B4A44]">Order Distribution</h3>
                <a href="http://localhost:5000/api/v1/analytics/export/orders.csv" target="_blank" rel="noreferrer" className="btn-outline py-2 px-4">
                  Export CSV Report
                </a>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0B4A44" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-[#E8E7DF] p-6 space-y-3">
              <h3 className="font-serif text-2xl text-[#0B4A44]">Recent Orders</h3>
              {orders.slice(0, 5).map((o) => (
                <div key={o.id} className="flex justify-between items-center py-2 border-b border-[#E8E7DF] text-xs">
                  <div>
                    <p className="font-semibold text-[#0B4A44]">{o.orderNumber}</p>
                    <p className="text-[10px] text-[#75817C]">{o.customerName} • {o.status.replace(/_/g, ' ')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{formatINR(o.totalAmount)}</span>
                    <button onClick={() => setInvoiceOrderId(o.id)} className="text-[#0B4A44] underline text-[11px]">Bill</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && isSuperAdmin && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Create Staff / Admin User */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.post('/admin/users', staffForm);
                setStaffForm({ fullName: '', email: '', phone: '', password: '', roleSlug: 'employee' });
                refetchUsers();
              }}
              className="lg:col-span-4 bg-white border border-[#E8E7DF] p-6 space-y-3 text-xs h-fit"
            >
              <h3 className="font-serif text-2xl text-[#0B4A44] flex items-center gap-2">
                <Users className="w-5 h-5 text-[#B99A62]" /> Create User / Staff
              </h3>
              <input required placeholder="Full Name" value={staffForm.fullName} onChange={(e) => setStaffForm({ ...staffForm, fullName: e.target.value })} className="w-full border border-[#E8E7DF] p-2.5" />
              <input required type="email" placeholder="Email Address" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} className="w-full border border-[#E8E7DF] p-2.5" />
              <input placeholder="Mobile Number" value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} className="w-full border border-[#E8E7DF] p-2.5" />
              <input required type="password" placeholder="Password (min 8 chars)" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} className="w-full border border-[#E8E7DF] p-2.5" />
              <select value={staffForm.roleSlug} onChange={(e) => setStaffForm({ ...staffForm, roleSlug: e.target.value })} className="w-full border border-[#E8E7DF] p-2.5">
                {(rbacData?.roles || []).map((r) => (
                  <option key={r.id} value={r.slug}>{r.name}</option>
                ))}
              </select>
              <button type="submit" className="btn-primary w-full">Create Account</button>
            </form>

            {/* All Platform Users Table */}
            <div className="lg:col-span-8 bg-white border border-[#E8E7DF] p-6 overflow-x-auto">
              <h3 className="font-serif text-2xl text-[#0B4A44] mb-4">All Platform Users ({allUsers.length})</h3>
              <table className="w-full text-xs text-left min-w-[620px]">
                <thead>
                  <tr className="border-b border-[#E8E7DF] text-[#75817C]">
                    <th className="py-2">User</th>
                    <th>Role</th>
                    <th>Verified</th>
                    <th>Status</th>
                    <th>Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E7DF]">
                  {allUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5">
                        <p className="font-medium text-[#0B4A44]">{u.fullName}</p>
                        <p className="text-[10px] text-[#75817C]">{u.email} {u.phone ? `• ${u.phone}` : ''}</p>
                      </td>
                      <td>
                        <select
                          value={u.roles[0] || 'customer'}
                          onChange={async (e) => {
                            await api.patch(`/admin/users/${u.id}`, { roleSlug: e.target.value });
                            refetchUsers();
                          }}
                          className="border border-[#E8E7DF] p-1 text-[11px]"
                        >
                          {(rbacData?.roles || []).map((r) => (
                            <option key={r.id} value={r.slug}>{r.name}</option>
                          ))}
                        </select>
                      </td>
                      <td>{u.isEmailVerified ? 'Yes' : 'Pending'}</td>
                      <td>
                        <span className={`px-2 py-0.5 text-[10px] uppercase ${u.isActive ? 'bg-[#D8E6DF] text-[#0B4A44]' : 'bg-red-100 text-red-700'}`}>
                          {u.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td>
                        <button
                          onClick={async () => {
                            await api.patch(`/admin/users/${u.id}`, { isActive: !u.isActive });
                            refetchUsers();
                          }}
                          className="text-[#0B4A44] underline text-[11px]"
                        >
                          {u.isActive ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Role & Permission Matrix */}
          {activeRole && (
            <div className="bg-white border border-[#E8E7DF] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-serif text-2xl text-[#0B4A44]">Role &amp; Permission Matrix</h3>
                  <p className="text-xs text-[#75817C]">Configure granular module permissions per role.</p>
                </div>
                <select value={activeRole.id} onChange={(e) => setSelectedRoleId(e.target.value)} className="border border-[#E8E7DF] p-2 text-xs">
                  {(rbacData?.roles || []).map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 text-xs">
                {(rbacData?.permissions || []).map((perm) => {
                  const checked = activeRole.permissionIds.includes(perm.id);
                  return (
                    <label key={perm.id} className={`flex items-center gap-2 p-2.5 border cursor-pointer ${checked ? 'border-[#0B4A44] bg-[#FBF8F2]' : 'border-[#E8E7DF]'}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={async () => {
                          const next = checked
                            ? activeRole.permissionIds.filter((id) => id !== perm.id)
                            : [...activeRole.permissionIds, perm.id];
                          await api.put(`/roles/${activeRole.id}/permissions`, { permissionIds: next });
                          refetchRbac();
                        }}
                      />
                      <span className="truncate" title={perm.description}>{perm.code}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'products' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.post('/gold-rates', rateForm);
                refetchRates();
              }}
              className="bg-white border border-[#E8E7DF] p-6 space-y-4"
            >
              <h3 className="font-serif text-2xl text-[#0B4A44]">Daily Gold &amp; Metal Rates</h3>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <select value={rateForm.metalType} onChange={(e) => setRateForm({ ...rateForm, metalType: e.target.value })} className="border border-[#E8E7DF] p-2">
                  <option value="Gold">Gold</option>
                  <option value="Silver">Silver</option>
                  <option value="Platinum">Platinum</option>
                </select>
                <select value={rateForm.purity} onChange={(e) => setRateForm({ ...rateForm, purity: e.target.value })} className="border border-[#E8E7DF] p-2">
                  <option value="24K">24K</option>
                  <option value="22K">22K</option>
                  <option value="18K">18K</option>
                  <option value="14K">14K</option>
                  <option value="925">925</option>
                </select>
                <input type="number" value={rateForm.ratePerGram} onChange={(e) => setRateForm({ ...rateForm, ratePerGram: Number(e.target.value) })} className="border border-[#E8E7DF] p-2" />
              </div>
              <button type="submit" className="btn-primary">Update Daily Rate</button>
              <div className="divide-y divide-[#E8E7DF] text-xs pt-2">
                {goldRates.map((r) => (
                  <div key={r.id} className="py-1.5 flex justify-between">
                    <span>{r.purity} {r.metalType}</span>
                    <strong>{formatINR(r.ratePerGram)}/g</strong>
                  </div>
                ))}
              </div>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.post('/products', { ...prodForm, categoryId: prodForm.categoryId || categories[0]?.id });
                setProdForm({ name: '', slug: '', sku: '', categoryId: '', description: '', mainImageUrl: '', sellingPrice: 55000, mrp: 60000, goldWeightGrams: 5.5, purity: '22K' });
                refetchProds();
              }}
              className="bg-white border border-[#E8E7DF] p-6 space-y-3 text-xs"
            >
              <h3 className="font-serif text-2xl text-[#0B4A44]">Add New Jewellery Creation</h3>
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="Product Name" value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') })} className="border border-[#E8E7DF] p-2" />
                <input required placeholder="SKU (e.g. ARN-NEW-01)" value={prodForm.sku} onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })} className="border border-[#E8E7DF] p-2" />
                <select value={prodForm.categoryId} onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })} className="border border-[#E8E7DF] p-2">
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <input required placeholder="Image URL" value={prodForm.mainImageUrl} onChange={(e) => setProdForm({ ...prodForm, mainImageUrl: e.target.value })} className="border border-[#E8E7DF] p-2" />
                <input type="number" required placeholder="Selling Price" value={prodForm.sellingPrice} onChange={(e) => setProdForm({ ...prodForm, sellingPrice: Number(e.target.value) })} className="border border-[#E8E7DF] p-2" />
                <input type="number" step="0.1" required placeholder="Gold Weight (g)" value={prodForm.goldWeightGrams} onChange={(e) => setProdForm({ ...prodForm, goldWeightGrams: Number(e.target.value) })} className="border border-[#E8E7DF] p-2" />
              </div>
              <textarea required placeholder="Description" value={prodForm.description} onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })} className="w-full border border-[#E8E7DF] p-2" rows={2} />
              <button type="submit" className="btn-primary">Create Product</button>
            </form>
          </div>

          <div className="bg-white border border-[#E8E7DF] p-6 overflow-x-auto">
            <h3 className="font-serif text-2xl text-[#0B4A44] mb-4">Catalogue ({products.length})</h3>
            <table className="w-full text-xs text-left">
              <thead><tr className="border-b border-[#E8E7DF] text-[#75817C]"><th className="py-2">SKU</th><th>Name</th><th>Purity</th><th>Price</th><th>Stock</th><th>Action</th></tr></thead>
              <tbody className="divide-y divide-[#E8E7DF]">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5">{p.sku}</td>
                    <td className="font-medium">{p.name}</td>
                    <td>{p.purity}</td>
                    <td>{formatINR(p.sellingPrice)}</td>
                    <td>{p.stockQuantity}</td>
                    <td>
                      <button onClick={async () => { await api.delete(`/products/${p.id}`); refetchProds(); }} className="text-red-700 hover:underline">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="bg-white border border-[#E8E7DF] p-6 overflow-x-auto">
          <table className="w-full text-xs text-left min-w-[680px]">
            <thead><tr className="border-b border-[#E8E7DF] text-[#75817C]"><th className="py-2">Order #</th><th>Customer</th><th>Total</th><th>Status</th><th>Update Status</th><th>Bill / Invoice</th></tr></thead>
            <tbody className="divide-y divide-[#E8E7DF]">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 font-medium text-[#0B4A44]">{o.orderNumber}</td>
                  <td>{o.customerName}</td>
                  <td>{formatINR(o.totalAmount)}</td>
                  <td className="uppercase text-[11px]">{o.status.replace(/_/g, ' ')}</td>
                  <td>
                    <select
                      value={o.status}
                      onChange={async (e) => {
                        await api.patch(`/orders/${o.id}/status`, { status: e.target.value });
                        refetchOrders();
                      }}
                      className="border border-[#E8E7DF] p-1.5 text-xs"
                    >
                      {['pending', 'payment_pending', 'payment_confirmed', 'confirmed', 'processing', 'awaiting_stock', 'ready_for_packing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancellation_requested', 'cancelled', 'return_requested', 'return_approved', 'return_picked_up', 'returned', 'refund_processing', 'refunded', 'exchange_requested', 'exchange_completed'].map((s) => (
                        <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button onClick={() => setInvoiceOrderId(o.id)} className="btn-outline py-1 px-2.5 text-[10px] inline-flex items-center gap-1">
                      <Printer className="w-3 h-3" /> Print Bill
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'returns' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white border border-[#E8E7DF] p-5 space-y-3">
            <h3 className="font-serif text-xl text-[#0B4A44]">Cancellations</h3>
            {cancellations.map((c) => (
              <div key={c.id} className="p-3 border border-[#E8E7DF] text-xs space-y-2">
                <p>{c.reason} ({c.status})</p>
                {c.status === 'requested' && (
                  <div className="flex gap-2">
                    <button onClick={async () => { await api.patch(`/cancellations/${c.id}/review`, { decision: 'approved' }); refetchCancels(); refetchRefunds(); }} className="btn-primary py-1 px-2 text-[10px]">Approve</button>
                    <button onClick={async () => { await api.patch(`/cancellations/${c.id}/review`, { decision: 'rejected' }); refetchCancels(); }} className="btn-outline py-1 px-2 text-[10px]">Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#E8E7DF] p-5 space-y-3">
            <h3 className="font-serif text-xl text-[#0B4A44]">Returns &amp; Inspection</h3>
            {returns.map((r) => (
              <div key={r.id} className="p-3 border border-[#E8E7DF] text-xs space-y-2">
                <p>{r.reason} ({r.status})</p>
                {r.status === 'requested' && (
                  <button onClick={async () => { await api.patch(`/returns/${r.id}/inspect`, { status: 'inspected', inspectionPassed: true, inspectionNotes: 'Hallmark intact' }); refetchReturns(); refetchRefunds(); }} className="btn-primary py-1 px-2 text-[10px]">
                    Pass Inspection &amp; Restock
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#E8E7DF] p-5 space-y-3">
            <h3 className="font-serif text-xl text-[#0B4A44]">Refunds</h3>
            {refunds.map((rf) => (
              <div key={rf.id} className="p-3 border border-[#E8E7DF] text-xs space-y-2">
                <p><strong>{formatINR(rf.amount)}</strong> — {rf.status}</p>
                {rf.status !== 'completed' && (
                  <button onClick={async () => { await api.patch(`/refunds/${rf.id}/process`, { status: 'completed' }); refetchRefunds(); }} className="btn-gold py-1 px-2 text-[10px]">
                    Mark Refund Completed
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'operations' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E8E7DF] p-6 space-y-3 text-xs">
              <h3 className="font-serif text-2xl text-[#0B4A44]">Boutique Locations ({stores.length})</h3>
              {stores.map((s) => (
                <div key={s.id} className="py-2 border-b border-[#E8E7DF] flex justify-between">
                  <span><strong>{s.name}</strong> ({s.code})</span>
                  <span className="text-[#75817C]">{s.city} • {s.phone}</span>
                </div>
              ))}
            </div>
            <div className="bg-white border border-[#E8E7DF] p-6 space-y-3 text-xs">
              <h3 className="font-serif text-2xl text-[#0B4A44]">Delivery Assignments ({deliveries.length})</h3>
              {deliveries.length === 0 ? <p className="text-[#75817C]">No active courier dispatches.</p> : deliveries.map((d) => (
                <div key={d.id} className="py-2 border-b border-[#E8E7DF] flex justify-between">
                  <span>{d.order?.orderNumber}</span>
                  <span className="uppercase text-[#0B4A44]">{d.status}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E8E7DF] p-6 overflow-x-auto">
            <h3 className="font-serif text-2xl text-[#0B4A44] mb-4">Central &amp; Store Inventory ({inventory.length})</h3>
            <table className="w-full text-xs text-left">
              <thead><tr className="border-b border-[#E8E7DF] text-[#75817C]"><th className="py-2">SKU</th><th>Product</th><th>Location</th><th>Available</th><th>Reserved</th><th>Restock</th></tr></thead>
              <tbody className="divide-y divide-[#E8E7DF]">
                {inventory.slice(0, 15).map((i) => (
                  <tr key={i.id}>
                    <td className="py-2">{i.sku}</td>
                    <td>{i.productName}</td>
                    <td className="uppercase">{i.locationType}</td>
                    <td>{i.quantityAvailable}</td>
                    <td>{i.quantityReserved}</td>
                    <td>
                      <button onClick={async () => { await api.post('/inventory/adjust', { inventoryId: i.id, movementType: 'inward', quantity: 5, notes: 'Super Admin restock' }); refetchInv(); }} className="btn-outline py-1 px-2 text-[10px]">
                        +5 Stock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'marketing' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E8E7DF] p-6 space-y-4">
            <h3 className="font-serif text-2xl text-[#0B4A44]">Coupons</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.post('/coupons', couponForm);
                setCouponForm({ code: '', discountType: 'percent', discountValue: 10, minOrderAmount: 20000 });
                refetchCoupons();
              }}
              className="flex gap-2 text-xs"
            >
              <input required placeholder="CODE" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })} className="border border-[#E8E7DF] p-2 w-28 uppercase" />
              <input type="number" required value={couponForm.discountValue} onChange={(e) => setCouponForm({ ...couponForm, discountValue: Number(e.target.value) })} className="border border-[#E8E7DF] p-2 w-20" />
              <button type="submit" className="btn-primary py-2 px-4">Add</button>
            </form>
            {coupons.map((c) => (
              <div key={c.id} className="flex justify-between text-xs py-2 border-b border-[#E8E7DF]">
                <strong>{c.code}</strong>
                <span>{c.discountValue}{c.discountType === 'percent' ? '%' : ' INR'} off • Used {c.usedCount}</span>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#E8E7DF] p-6 overflow-x-auto">
            <h3 className="font-serif text-2xl text-[#0B4A44] mb-4">Customer CRM ({customers.length})</h3>
            <div className="divide-y divide-[#E8E7DF]">
              {customers.map((c) => (
                <div key={c.id} className="flex flex-wrap justify-between items-center text-xs py-3 gap-2">
                  <div>
                    <p className="font-medium text-[#0B4A44]">
                      {c.fullName}{' '}
                      {c.isEmailVerified && <span className="ml-1 text-[9px] uppercase bg-[#D8E6DF] text-[#0B4A44] px-1.5 py-0.5">Verified</span>}
                    </p>
                    <p className="text-[#75817C]">{c.email} {c.phone ? `• ${c.phone}` : ''}</p>
                    {c.city && <p className="text-[11px] text-[#75817C]">{c.city}</p>}
                  </div>
                  <div className="text-right">
                    <p className="uppercase text-[#B99A62] font-medium">{c.segment} • {c.orderCount ?? 0} orders</p>
                    <p className="font-semibold">{formatINR(c.lifetimeValue)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'cms' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E8E7DF] p-6 space-y-3">
            <h3 className="font-serif text-2xl text-[#0B4A44] mb-2">Homepage Sections</h3>
            {(cmsData?.sections || []).map((s: { id: string; title: string; sectionKey: string; isActive: boolean; displayOrder: number }) => (
              <div key={s.id} className="flex items-center justify-between p-3 border border-[#E8E7DF] text-xs">
                <div>
                  <strong>{s.displayOrder}. {s.title}</strong>
                  <span className="ml-2 text-[#75817C]">({s.sectionKey})</span>
                </div>
                <button
                  onClick={async () => {
                    await api.patch(`/cms/homepage/${s.id}`, { isActive: !s.isActive });
                    refetchCms();
                  }}
                  className={`px-3 py-1 uppercase text-[10px] ${s.isActive ? 'bg-[#0B4A44] text-white' : 'bg-gray-200'}`}
                >
                  {s.isActive ? 'Active' : 'Hidden'}
                </button>
              </div>
            ))}
          </div>

          {isSuperAdmin && (
            <div className="bg-white border border-[#E8E7DF] p-6 space-y-3">
              <h3 className="font-serif text-2xl text-[#0B4A44] mb-2">Platform Settings</h3>
              {settingsList.map((st) => (
                <div key={st.id} className="flex items-center justify-between gap-2 py-2 border-b border-[#E8E7DF] text-xs">
                  <span className="font-medium text-[#0B4A44]">{st.key}</span>
                  <input
                    defaultValue={st.value}
                    onBlur={async (e) => {
                      if (e.target.value !== st.value) {
                        await api.put('/settings', [{ key: st.key, value: e.target.value, group: st.group, isPublic: true }]);
                        refetchSettings();
                      }
                    }}
                    className="border border-[#E8E7DF] px-2 py-1 text-xs w-48"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'system' && isSuperAdmin && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E8E7DF] p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-serif text-2xl text-[#0B4A44]">SQLite Database Backup</h3>
              <p className="text-xs text-[#75817C]">Create an instant hot backup of the SQLite WAL database.</p>
            </div>
            <button onClick={async () => { const { data } = await api.post('/system/backup'); alert(`Backup saved: ${data.data.backupPath}`); }} className="btn-primary">
              Create Backup Now
            </button>
          </div>
          <div className="bg-white border border-[#E8E7DF] p-6">
            <h3 className="font-serif text-2xl text-[#0B4A44] mb-4">Audit Logs ({auditLogs.length})</h3>
            <div className="space-y-2 text-xs max-h-96 overflow-y-auto">
              {auditLogs.map((a) => (
                <div key={a.id} className="py-2 border-b border-[#E8E7DF] flex justify-between">
                  <span><strong className="text-[#0B4A44]">{a.action}</strong> on {a.entityType} {a.entityId ? `(${a.entityId.slice(0, 8)})` : ''}</span>
                  <span className="text-[#75817C]">{a.createdAt}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {invoiceOrderId && <InvoiceModal orderId={invoiceOrderId} onClose={() => setInvoiceOrderId(null)} />}
    </DashboardLayout>
  );
}
