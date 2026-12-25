import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Printer, Trash2, Edit2, Plus, ShoppingBag } from 'lucide-react';
import { api, formatINR } from '../services/api';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import { InvoiceModal } from '../components/order/InvoiceModal';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'orders', label: 'My Orders & Bills' },
  { id: 'returns', label: 'Returns & Refunds' },
  { id: 'wishlist', label: 'Saved Wishlist' },
  { id: 'addresses', label: 'Saved Addresses' },
  { id: 'tickets', label: 'Support Concierge' },
  { id: 'profile', label: 'Profile & Security' },
];

export function CustomerDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'overview';
  const [tab, setTab] = useState(initialTab);
  const queryClient = useQueryClient();
  const { user, refreshMe } = useAuthStore();
  const { addItem, toggleWishlist } = useCartStore();

  const [invoiceOrderId, setInvoiceOrderId] = useState<string | null>(null);
  const [cancelModalOrderId, setCancelModalOrderId] = useState<string | null>(null);
  const [returnModalOrderId, setReturnModalOrderId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [comments, setComments] = useState('');
  const [ticketForm, setTicketForm] = useState({ subject: '', description: '' });

  // Address CRUD state
  const [editingAddrId, setEditingAddrId] = useState<string | null>(null);
  const [addrForm, setAddrForm] = useState({ label: 'Home', recipientName: '', phone: '', addressLine1: '', city: '', state: '', postalCode: '', isDefault: false });
  const [showAddrForm, setShowAddrForm] = useState(false);

  // Profile edit state
  const [profileForm, setProfileForm] = useState({ fullName: user?.fullName || '', phone: user?.phone || '', preferredMetal: '22K Yellow Gold', ringSize: '14', bangleSize: '2.4' });
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t && TABS.some((x) => x.id === t)) setTab(t);
  }, [searchParams]);

  const handleTabChange = (nextTab: string) => {
    setTab(nextTab);
    setSearchParams({ tab: nextTab });
  };

  const { data: orders = [], refetch: refetchOrders } = useQuery<Array<{ id: string; orderNumber: string; status: string; paymentMethod: string; paymentStatus: string; totalAmount: number; createdAt: string; trackingNumber?: string; items: Array<{ id: string; productName: string; quantity: number; totalPrice: number }> }>>({
    queryKey: ['my-orders'],
    queryFn: async () => (await api.get('/my-orders')).data.data,
  });

  const { data: returnsData, refetch: refetchReturns } = useQuery({
    queryKey: ['my-returns'],
    queryFn: async () => (await api.get('/my-returns')).data.data,
  });

  const { data: wishlist = [], refetch: refetchWishlist } = useQuery<Array<{ id: string; product: { id: string; name: string; slug: string; mainImageUrl: string; sellingPrice: number; purity: string } }>>({
    queryKey: ['wishlist'],
    queryFn: async () => (await api.get('/wishlist')).data.data,
  });

  const { data: addresses = [], refetch: refetchAddr } = useQuery<Array<{ id: string; label: string; recipientName: string; addressLine1: string; city: string; state: string; postalCode: string; phone: string; isDefault: boolean }>>({
    queryKey: ['addresses'],
    queryFn: async () => (await api.get('/addresses')).data.data,
  });

  const { data: tickets = [], refetch: refetchTickets } = useQuery<Array<{ id: string; ticketNumber: string; subject: string; status: string; priority: string; createdAt: string }>>({
    queryKey: ['my-tickets'],
    queryFn: async () => (await api.get('/support/tickets')).data.data,
  });

  const submitCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelModalOrderId) return;
    await api.post(`/orders/${cancelModalOrderId}/cancel-request`, { reason, comments });
    setCancelModalOrderId(null);
    setReason('');
    setComments('');
    refetchOrders();
    refetchReturns();
  };

  const submitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnModalOrderId) return;
    await api.post(`/orders/${returnModalOrderId}/return-request`, { reason, comments });
    setReturnModalOrderId(null);
    setReason('');
    setComments('');
    refetchOrders();
    refetchReturns();
  };

  const saveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingAddrId) {
      await api.patch(`/addresses/${editingAddrId}`, addrForm);
    } else {
      await api.post('/addresses', addrForm);
    }
    setShowAddrForm(false);
    setEditingAddrId(null);
    setAddrForm({ label: 'Home', recipientName: '', phone: '', addressLine1: '', city: '', state: '', postalCode: '', isDefault: false });
    refetchAddr();
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.patch('/auth/me', profileForm);
    await refreshMe();
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 3000);
  };

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/support/tickets', ticketForm);
    setTicketForm({ subject: '', description: '' });
    refetchTickets();
  };

  return (
    <DashboardLayout title={`Welcome, ${user?.fullName || 'Patron'}`} roleLabel="Patron Account" tabs={TABS} activeTab={tab} onTabChange={handleTabChange}>
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="bg-white border border-[#E8E7DF] p-6 cursor-pointer" onClick={() => handleTabChange('orders')}>
              <p className="text-xs uppercase tracking-wider text-[#75817C]">Total Orders</p>
              <p className="font-serif text-4xl text-[#0B4A44] mt-2">{orders.length}</p>
            </div>
            <div className="bg-white border border-[#E8E7DF] p-6 cursor-pointer" onClick={() => handleTabChange('wishlist')}>
              <p className="text-xs uppercase tracking-wider text-[#75817C]">Saved Wishlist</p>
              <p className="font-serif text-4xl text-[#0B4A44] mt-2">{wishlist.length}</p>
            </div>
            <div className="bg-white border border-[#E8E7DF] p-6 cursor-pointer" onClick={() => handleTabChange('addresses')}>
              <p className="text-xs uppercase tracking-wider text-[#75817C]">Saved Addresses</p>
              <p className="font-serif text-4xl text-[#0B4A44] mt-2">{addresses.length}</p>
            </div>
          </div>

          {orders.length > 0 && (
            <div className="bg-white border border-[#E8E7DF] p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-serif text-2xl text-[#0B4A44]">Recent Orders</h2>
                <button onClick={() => handleTabChange('orders')} className="text-xs text-[#0B4A44] underline">View All</button>
              </div>
              {orders.slice(0, 3).map((o) => (
                <div key={o.id} className="py-3 border-b border-[#E8E7DF] flex flex-wrap justify-between items-center text-xs gap-2">
                  <div><strong>{o.orderNumber}</strong> • {o.createdAt.slice(0, 10)}</div>
                  <div className="flex items-center gap-3">
                    <span className="uppercase px-2.5 py-0.5 bg-[#FBF8F2] border border-[#E8E7DF]">{o.status.replace(/_/g, ' ')}</span>
                    <strong>{formatINR(o.totalAmount)}</strong>
                    <button onClick={() => setInvoiceOrderId(o.id)} className="text-[#0B4A44] underline">Print Bill</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white border border-[#E8E7DF] p-10 text-center space-y-3">
              <p className="font-serif text-2xl text-[#0B4A44]">No orders yet</p>
              <Link to="/shop" className="btn-primary inline-block">Explore Jewellery</Link>
            </div>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="bg-white border border-[#E8E7DF] p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[#E8E7DF] pb-3">
                  <div>
                    <span className="font-semibold text-sm text-[#0B4A44]">{o.orderNumber}</span>
                    <span className="ml-3 text-xs text-[#75817C]">{o.createdAt.slice(0, 10)}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 bg-[#FBF8F2] border border-[#E8E7DF] text-[11px] uppercase tracking-wider font-medium text-[#0B4A44]">
                      {o.status.replace(/_/g, ' ')}
                    </span>
                    <span className="font-semibold text-sm">{formatINR(o.totalAmount)}</span>
                  </div>
                </div>
                <div className="text-xs space-y-1">
                  {o.items?.map((i) => (
                    <p key={i.id}>{i.productName} × {i.quantity} — {formatINR(i.totalPrice)}</p>
                  ))}
                  {o.trackingNumber && <p className="text-[#0B4A44] pt-1">Tracking: {o.trackingNumber}</p>}
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <button onClick={() => setInvoiceOrderId(o.id)} className="btn-primary py-1.5 px-3 text-[11px] inline-flex items-center gap-1.5">
                    <Printer className="w-3.5 h-3.5" /> Print Bill / Invoice
                  </button>
                  {['pending', 'payment_pending', 'confirmed', 'processing'].includes(o.status) && (
                    <button onClick={() => setCancelModalOrderId(o.id)} className="btn-outline py-1.5 px-3 text-[11px]">
                      Request Cancellation
                    </button>
                  )}
                  {o.status === 'delivered' && (
                    <button onClick={() => setReturnModalOrderId(o.id)} className="btn-outline py-1.5 px-3 text-[11px]">
                      Request Return / Exchange
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'returns' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-[#E8E7DF] p-5">
            <h3 className="font-serif text-xl text-[#0B4A44] mb-3">Cancellation Requests</h3>
            {(returnsData?.cancellations || []).map((c: { id: string; reason: string; status: string }) => (
              <div key={c.id} className="py-2 border-b border-[#E8E7DF] text-xs">
                <p className="font-medium">{c.reason}</p>
                <span className="text-[10px] uppercase text-[#B99A62]">{c.status}</span>
              </div>
            ))}
          </div>
          <div className="bg-white border border-[#E8E7DF] p-5">
            <h3 className="font-serif text-xl text-[#0B4A44] mb-3">Return Requests</h3>
            {(returnsData?.returns || []).map((r: { id: string; reason: string; status: string }) => (
              <div key={r.id} className="py-2 border-b border-[#E8E7DF] text-xs">
                <p className="font-medium">{r.reason}</p>
                <span className="text-[10px] uppercase text-[#B99A62]">{r.status}</span>
              </div>
            ))}
          </div>
          <div className="bg-white border border-[#E8E7DF] p-5">
            <h3 className="font-serif text-xl text-[#0B4A44] mb-3">Refund Status</h3>
            {(returnsData?.refunds || []).map((rf: { id: string; amount: number; status: string }) => (
              <div key={rf.id} className="py-2 border-b border-[#E8E7DF] text-xs">
                <p className="font-medium">{formatINR(rf.amount)}</p>
                <span className="text-[10px] uppercase text-[#0B4A44]">{rf.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'wishlist' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {wishlist.length === 0 ? (
            <div className="col-span-full bg-white border border-[#E8E7DF] p-10 text-center space-y-3">
              <p className="font-serif text-2xl text-[#0B4A44]">Your wishlist is empty</p>
              <Link to="/shop" className="btn-primary inline-block">Discover Creations</Link>
            </div>
          ) : (
            wishlist.map((w) => (
              <div key={w.id} className="bg-white border border-[#E8E7DF] p-4 flex flex-col justify-between">
                <Link to={`/product/${w.product.slug}`}>
                  <img src={w.product.mainImageUrl} alt={w.product.name} className="w-full h-48 object-cover" />
                  <p className="font-serif text-lg text-[#0B4A44] mt-3">{w.product.name}</p>
                  <p className="text-xs font-semibold mt-1">{formatINR(w.product.sellingPrice)}</p>
                </Link>
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={async () => {
                      await addItem(w.product.id, undefined, 1);
                    }}
                    className="btn-primary flex-1 py-2 text-[10px] inline-flex items-center justify-center gap-1"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" /> Move to Bag
                  </button>
                  <button
                    onClick={async () => {
                      await toggleWishlist(w.product.id);
                      refetchWishlist();
                      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
                    }}
                    className="btn-outline py-2 px-3 text-[10px]"
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-serif text-2xl text-[#0B4A44]">Delivery Addresses</h2>
            <button
              onClick={() => {
                setEditingAddrId(null);
                setAddrForm({ label: 'Home', recipientName: '', phone: '', addressLine1: '', city: '', state: '', postalCode: '', isDefault: false });
                setShowAddrForm(!showAddrForm);
              }}
              className="btn-primary py-2 px-4 inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Address
            </button>
          </div>

          {showAddrForm && (
            <form onSubmit={saveAddress} className="bg-white border border-[#E8E7DF] p-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input required placeholder="Label (Home, Office)" value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} className="border border-[#E8E7DF] p-2.5" />
              <input required placeholder="Recipient Name" value={addrForm.recipientName} onChange={(e) => setAddrForm({ ...addrForm, recipientName: e.target.value })} className="border border-[#E8E7DF] p-2.5" />
              <input required placeholder="Mobile Number" value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} className="border border-[#E8E7DF] p-2.5" />
              <input required placeholder="6-digit PIN Code" value={addrForm.postalCode} onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })} className="border border-[#E8E7DF] p-2.5" />
              <input required placeholder="Address Line 1" value={addrForm.addressLine1} onChange={(e) => setAddrForm({ ...addrForm, addressLine1: e.target.value })} className="sm:col-span-2 border border-[#E8E7DF] p-2.5" />
              <input required placeholder="City" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} className="border border-[#E8E7DF] p-2.5" />
              <input required placeholder="State" value={addrForm.state} onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })} className="border border-[#E8E7DF] p-2.5" />
              <label className="flex items-center gap-2 sm:col-span-2">
                <input type="checkbox" checked={addrForm.isDefault} onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })} />
                <span>Set as default delivery address</span>
              </label>
              <div className="sm:col-span-2 flex gap-2">
                <button type="submit" className="btn-primary py-2 px-5">{editingAddrId ? 'Update Address' : 'Save Address'}</button>
                <button type="button" onClick={() => setShowAddrForm(false)} className="btn-outline py-2 px-5">Cancel</button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {addresses.map((a) => (
              <div key={a.id} className="bg-white border border-[#E8E7DF] p-5 text-xs space-y-2 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center">
                    <p className="font-semibold text-sm text-[#0B4A44]">{a.recipientName} ({a.label})</p>
                    {a.isDefault && <span className="text-[10px] uppercase bg-[#0B4A44] text-white px-2 py-0.5">Default</span>}
                  </div>
                  <p className="mt-1">{a.addressLine1}, {a.city}, {a.state} - {a.postalCode}</p>
                  <p className="text-[#75817C]">{a.phone}</p>
                </div>
                <div className="flex gap-3 pt-2 border-t border-[#E8E7DF]">
                  <button
                    onClick={() => {
                      setEditingAddrId(a.id);
                      setAddrForm({ label: a.label, recipientName: a.recipientName, phone: a.phone, addressLine1: a.addressLine1, city: a.city, state: a.state, postalCode: a.postalCode, isDefault: a.isDefault });
                      setShowAddrForm(true);
                    }}
                    className="text-[#0B4A44] inline-flex items-center gap-1 hover:underline"
                  >
                    <Edit2 className="w-3 h-3" /> Edit
                  </button>
                  <button
                    onClick={async () => {
                      await api.delete(`/addresses/${a.id}`);
                      refetchAddr();
                    }}
                    className="text-red-700 inline-flex items-center gap-1 hover:underline"
                  >
                    <Trash2 className="w-3 h-3" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'tickets' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={submitTicket} className="bg-white border border-[#E8E7DF] p-6 space-y-4">
            <h3 className="font-serif text-2xl text-[#0B4A44]">Open Support Ticket</h3>
            <input required value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} placeholder="Subject" className="w-full border border-[#E8E7DF] p-3 text-xs" />
            <textarea required value={ticketForm.description} onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })} rows={4} placeholder="How can our concierge assist you?" className="w-full border border-[#E8E7DF] p-3 text-xs" />
            <button type="submit" className="btn-primary">Submit Ticket</button>
          </form>
          <div className="bg-white border border-[#E8E7DF] p-6 space-y-3">
            <h3 className="font-serif text-2xl text-[#0B4A44]">My Tickets</h3>
            {tickets.map((t) => (
              <div key={t.id} className="p-3 border border-[#E8E7DF] text-xs flex justify-between">
                <div>
                  <p className="font-semibold">{t.ticketNumber}: {t.subject}</p>
                  <p className="text-[#75817C]">{t.createdAt.slice(0, 10)}</p>
                </div>
                <span className="uppercase text-[10px] text-[#0B4A44] font-semibold">{t.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <div className="bg-white border border-[#E8E7DF] p-6 max-w-lg space-y-5 text-xs">
          <h2 className="font-serif text-2xl text-[#0B4A44]">Personal Information &amp; Sizing</h2>
          {profileSaved && <div className="p-2.5 bg-[#D8E6DF] text-[#0B4A44] font-medium">Profile updated successfully.</div>}
          <form onSubmit={saveProfile} className="space-y-3">
            <div>
              <label className="block mb-1 text-[#75817C]">Full Name</label>
              <input value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} className="w-full border border-[#E8E7DF] p-2.5" />
            </div>
            <div>
              <label className="block mb-1 text-[#75817C]">Mobile Number</label>
              <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full border border-[#E8E7DF] p-2.5" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 text-[#75817C]">Ring Size</label>
                <input value={profileForm.ringSize} onChange={(e) => setProfileForm({ ...profileForm, ringSize: e.target.value })} className="w-full border border-[#E8E7DF] p-2.5" />
              </div>
              <div>
                <label className="block mb-1 text-[#75817C]">Bangle Size</label>
                <input value={profileForm.bangleSize} onChange={(e) => setProfileForm({ ...profileForm, bangleSize: e.target.value })} className="w-full border border-[#E8E7DF] p-2.5" />
              </div>
            </div>
            <button type="submit" className="btn-primary">Save Profile</button>
          </form>

          <div className="pt-4 border-t border-[#E8E7DF]">
            <button onClick={async () => { await api.post('/auth/logout-all'); alert('All other sessions revoked'); }} className="btn-outline">
              Logout From All Devices
            </button>
          </div>
        </div>
      )}

      {/* Cancel / Return Modals */}
      {(cancelModalOrderId || returnModalOrderId) && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={cancelModalOrderId ? submitCancel : submitReturn} className="bg-white max-w-md w-full p-6 space-y-4">
            <h3 className="font-serif text-2xl text-[#0B4A44]">{cancelModalOrderId ? 'Request Cancellation' : 'Request Return / Exchange'}</h3>
            <select required value={reason} onChange={(e) => setReason(e.target.value)} className="w-full border border-[#E8E7DF] p-2.5 text-xs">
              <option value="">Select Reason...</option>
              <option value="Ordered wrong size">Ordered wrong size</option>
              <option value="Changed mind">Changed mind</option>
              <option value="Delivery timeline delay">Delivery timeline delay</option>
              <option value="Product damaged or mismatched">Product damaged or mismatched</option>
            </select>
            <textarea value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Additional comments (optional)..." rows={3} className="w-full border border-[#E8E7DF] p-3 text-xs" />
            <div className="flex gap-3">
              <button type="submit" className="btn-primary flex-1">Submit Request</button>
              <button type="button" onClick={() => { setCancelModalOrderId(null); setReturnModalOrderId(null); }} className="btn-outline">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {invoiceOrderId && <InvoiceModal orderId={invoiceOrderId} onClose={() => setInvoiceOrderId(null)} />}
    </DashboardLayout>
  );
}
