import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, CheckCircle2, Printer } from 'lucide-react';
import { api, formatINR } from '../services/api';
import { useCartStore } from '../store/useCartStore';
import { InvoiceModal } from '../components/order/InvoiceModal';

export function CheckoutPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { cart, fetchCart } = useCartStore();
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cashfree' | 'upi' | 'card' | 'netbanking' | 'cod'>('razorpay');
  const [gstin, setGstin] = useState('');
  const [newAddr, setNewAddr] = useState({ label: 'Home', recipientName: '', phone: '', addressLine1: '', city: '', state: '', postalCode: '', isDefault: true });
  const [useNewAddr, setUseNewAddr] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<{ id: string; orderNumber: string; totalAmount: number } | null>(null);
  const [showInvoice, setShowInvoice] = useState(false);

  const { data: addresses = [], refetch: refetchAddresses } = useQuery<Array<{ id: string; label: string; recipientName: string; phone: string; addressLine1: string; city: string; state: string; postalCode: string; isDefault: boolean }>>({
    queryKey: ['addresses'],
    queryFn: async () => (await api.get('/addresses')).data.data,
  });

  const activeAddressId = selectedAddressId || addresses.find((a) => a.isDefault)?.id || addresses[0]?.id;

  const handleSaveAddress = async () => {
    setError('');
    try {
      const { data } = await api.post('/addresses', newAddr);
      await refetchAddresses();
      setSelectedAddressId(data.data.id);
      setUseNewAddr(false);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Could not save address');
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setPlacing(true);
    try {
      const payload: Record<string, unknown> = {
        paymentMethod,
        gstin: gstin || undefined,
      };
      if (useNewAddr || !activeAddressId) {
        payload.shippingAddress = newAddr;
      } else {
        payload.addressId = activeAddressId;
      }

      const { data } = await api.post('/checkout/orders', payload);
      const order = data.data;

      if (paymentMethod !== 'cod') {
        await api.post('/payments/verify', {
          orderId: order.id,
          gatewayTransactionId: `pay_arn_${Date.now()}`,
        });
      }

      await fetchCart();
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      setConfirmedOrder(order);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Checkout failed');
    } finally {
      setPlacing(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-xl mx-auto my-12 px-4">
        <div className="bg-white border border-[#E8E7DF] p-8 sm:p-10 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#0B4A44] mx-auto" />
          <p className="text-[11px] uppercase tracking-[0.25em] text-[#B99A62]">Order Confirmed</p>
          <h1 className="font-serif text-4xl text-[#0B4A44]">Thank You for Your Patronage</h1>
          <p className="text-sm text-[#3C3C3C]">
            Order <strong>{confirmedOrder.orderNumber}</strong> for <strong>{formatINR(confirmedOrder.totalAmount)}</strong> is confirmed with BIS/IGI certification.
          </p>
          <div className="pt-4 flex flex-wrap gap-3 justify-center">
            <button onClick={() => setShowInvoice(true)} className="btn-gold inline-flex items-center gap-2">
              <Printer className="w-4 h-4" /> Print Tax Invoice / Bill
            </button>
            <button onClick={() => navigate('/customer?tab=orders')} className="btn-primary">Track My Order</button>
            <button onClick={() => navigate('/shop')} className="btn-outline">Continue Shopping</button>
          </div>
        </div>
        {showInvoice && <InvoiceModal orderId={confirmedOrder.id} onClose={() => setShowInvoice(false)} />}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-serif text-4xl text-[#0B4A44] mb-8">Insured Checkout</h1>
      {error && <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 text-xs">{error}</div>}

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E8E7DF] p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="font-serif text-2xl text-[#0B4A44]">1. Delivery Address</h2>
              {addresses.length > 0 && (
                <button type="button" onClick={() => setUseNewAddr(!useNewAddr)} className="text-xs text-[#0B4A44] underline">
                  {useNewAddr ? 'Use Saved Address' : '+ Add New Address'}
                </button>
              )}
            </div>

            {!useNewAddr && addresses.length > 0 ? (
              <div className="space-y-3">
                {addresses.map((a) => (
                  <label key={a.id} className={`block border p-4 cursor-pointer ${activeAddressId === a.id ? 'border-[#0B4A44] bg-[#FBF8F2]' : 'border-[#E8E7DF]'}`}>
                    <input
                      type="radio"
                      name="addr"
                      checked={activeAddressId === a.id}
                      onChange={() => setSelectedAddressId(a.id)}
                      className="mr-3"
                    />
                    <span className="text-sm font-semibold">{a.recipientName} ({a.label})</span>
                    <p className="text-xs text-[#7A7468] mt-1 ml-6">{a.addressLine1}, {a.city}, {a.state} — {a.postalCode} • {a.phone}</p>
                  </label>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <input required placeholder="Full Name" value={newAddr.recipientName} onChange={(e) => setNewAddr({ ...newAddr, recipientName: e.target.value })} className="border border-[#E8E7DF] p-3" />
                <input required placeholder="Mobile Number" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} className="border border-[#E8E7DF] p-3" />
                <input required placeholder="Address Line 1" value={newAddr.addressLine1} onChange={(e) => setNewAddr({ ...newAddr, addressLine1: e.target.value })} className="sm:col-span-2 border border-[#E8E7DF] p-3" />
                <input required placeholder="City" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} className="border border-[#E8E7DF] p-3" />
                <input required placeholder="State" value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} className="border border-[#E8E7DF] p-3" />
                <input required placeholder="6-digit PIN Code" value={newAddr.postalCode} onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })} className="border border-[#E8E7DF] p-3" />
                <button type="button" onClick={handleSaveAddress} className="btn-outline py-2">Save to Address Book</button>
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E8E7DF] p-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#0B4A44]">2. Payment Method</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              {[
                ['razorpay', 'Razorpay (All Modes)'],
                ['cashfree', 'Cashfree Secure'],
                ['upi', 'UPI / QR'],
                ['card', 'Credit / Debit Card'],
                ['netbanking', 'Net Banking'],
                ['cod', 'Cash on Delivery (≤ ₹50k)'],
              ].map(([id, label]) => (
                <button
                  type="button"
                  key={id}
                  onClick={() => setPaymentMethod(id as typeof paymentMethod)}
                  className={`p-3 border text-left ${paymentMethod === id ? 'border-[#0B4A44] bg-[#0B4A44] text-white' : 'border-[#E8E7DF]'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider block mb-1">GSTIN (Optional for B2B Invoice)</label>
              <input value={gstin} onChange={(e) => setGstin(e.target.value)} placeholder="e.g. 21AAACZ1234F1Z5" className="w-full border border-[#E8E7DF] p-2.5 text-xs" />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white border border-[#E8E7DF] p-6 space-y-4 sticky top-28">
            <h2 className="font-serif text-2xl text-[#0B4A44]">Order Summary</h2>
            <div className="divide-y divide-[#E8E7DF] max-h-60 overflow-y-auto">
              {cart.items.map((item) => (
                <div key={item.id} className="py-3 flex justify-between text-xs">
                  <div>
                    <p className="font-medium">{item.name} × {item.quantity}</p>
                    <p className="text-[#7A7468]">{item.purity} {item.metalType}</p>
                  </div>
                  <span className="font-semibold">{formatINR(item.lineTotal)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-2 text-xs pt-3 border-t border-[#E8E7DF]">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(cart.subtotal)}</span></div>
              {cart.discountAmount > 0 && <div className="flex justify-between text-[#0B4A44]"><span>Discount</span><span>-{formatINR(cart.discountAmount)}</span></div>}
              <div className="flex justify-between"><span>GST (3%)</span><span>{formatINR(cart.taxAmount)}</span></div>
              <div className="flex justify-between"><span>Insured Shipping</span><span>{cart.shippingCharge === 0 ? 'Complimentary' : formatINR(cart.shippingCharge)}</span></div>
              <div className="flex justify-between text-base font-semibold pt-2 border-t border-[#E8E7DF]">
                <span>Total Payable</span><span>{formatINR(cart.totalAmount)}</span>
              </div>
            </div>
            <button type="submit" disabled={placing || cart.items.length === 0} className="btn-primary w-full">
              {placing ? 'Securing Order...' : `Pay ${formatINR(cart.totalAmount)} & Place Order`}
            </button>
            <p className="text-[11px] text-[#7A7468] flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#B99A62]" /> 256-bit Encrypted • 100% Transit Insured
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
