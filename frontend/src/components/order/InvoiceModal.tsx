import { useQuery } from '@tanstack/react-query';
import { Printer, X, ShieldCheck } from 'lucide-react';
import { api, formatINR } from '../../services/api';

function numberToIndianWords(num: number): string {
  const n = Math.round(num);
  if (n === 0) return 'Zero';
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'SevenTeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const twoDigits = (x: number) => (x < 20 ? a[x] : `${b[Math.floor(x / 10)]}${x % 10 ? ' ' + a[x % 10] : ''}`);
  const threeDigits = (x: number) => {
    const h = Math.floor(x / 100);
    const r = x % 100;
    return `${h ? a[h] + ' Hundred' + (r ? ' ' : '') : ''}${r ? twoDigits(r) : ''}`;
  };
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;
  const parts = [
    crore ? `${twoDigits(crore)} Crore` : '',
    lakh ? `${twoDigits(lakh)} Lakh` : '',
    thousand ? `${twoDigits(thousand)} Thousand` : '',
    rest ? threeDigits(rest) : '',
  ].filter(Boolean);
  return `Rupees ${parts.join(' ')} Only`;
}

export function InvoiceModal({ orderId, onClose }: { orderId: string; onClose: () => void }) {
  const { data: order, isLoading } = useQuery({
    queryKey: ['order-invoice', orderId],
    queryFn: async () => (await api.get(`/orders/${orderId}`)).data.data,
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:block print:bg-white print:p-0" onClick={onClose}>
      <div
        className="bg-white max-w-4xl w-full shadow-2xl rounded-[4px] max-h-[92vh] overflow-y-auto print:shadow-none print:max-h-none print:overflow-visible"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Screen-only Action Bar */}
        <div className="px-6 py-4 bg-[#FBF8F2] border-b border-[#E8E7DF] flex justify-between items-center print:hidden">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#B98E4C]">GST Tax Invoice</p>
            <h2 className="font-serif text-2xl text-[#0B4A44]">Invoice Preview &amp; Print</h2>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => window.print()} className="btn-primary py-2 px-5 inline-flex items-center gap-2">
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
            <button onClick={onClose} className="p-2 text-[#7A7468] hover:text-[#0B4A44]" aria-label="Close">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {isLoading || !order ? (
          <div className="py-16 text-center text-xs">Loading tax invoice...</div>
        ) : (
          <div id="arnika-printable-invoice" className="p-6 sm:p-8 space-y-6 text-xs text-[#3C3C3C] bg-white">
            {/* Top Emerald-Teal Luxury Banner */}
            <div className="bg-[#0B4A44] text-white p-6 rounded-[3px] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="space-y-1">
                <div className="inline-block bg-white px-3 py-1.5 rounded-[2px] mb-1">
                  <img src="/arnika-logo.png" alt="Arnika" className="h-8 w-auto" />
                </div>
                <p className="font-semibold text-sm text-[#E4D2B0]">KD Gold &amp; Diamonds Pvt. Ltd.</p>
                <p className="text-[11px] text-[#D8E6DF]">H1, Maharishi College Square, Janpath Road, Bhubaneswar, Odisha – 751007</p>
                <p className="text-[11px] text-[#D8E6DF]">GSTIN: 21AAACK1234F1Z9 • Phone: 070083 18008 • HSN: 7113</p>
              </div>
              <div className="sm:text-right space-y-1 border-t sm:border-t-0 pt-3 sm:pt-0 border-white/15 w-full sm:w-auto">
                <p className="text-lg font-serif tracking-[0.18em] text-[#E4D2B0] uppercase">Tax Invoice</p>
                <p><strong>Invoice #:</strong> {order.invoice?.invoiceNumber || `INV-${order.orderNumber}`}</p>
                <p><strong>Order #:</strong> {order.orderNumber}</p>
                <p><strong>Date:</strong> {order.createdAt?.slice(0, 10)}</p>
                <p><strong>Status:</strong> {order.status?.replace(/_/g, ' ').toUpperCase()}</p>
              </div>
            </div>

            {/* Customer, Shipping & Payment Grid */}
            {(() => {
              const addr = order.shippingAddressSnapshot ? JSON.parse(order.shippingAddressSnapshot) : {};
              return (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-[#FBF8F2] p-4 border border-[#E8E7DF] rounded-[2px]">
                    <p className="uppercase text-[10px] tracking-wider text-[#B98E4C] font-semibold mb-1.5">Billed To</p>
                    <p className="font-semibold text-[#0B4A44] text-sm">{order.customer?.fullName || addr.recipientName}</p>
                    <p>{order.customer?.email}</p>
                    <p>{order.customer?.phone || addr.phone}</p>
                    {order.gstin && <p className="mt-1 font-medium">GSTIN: {order.gstin}</p>}
                  </div>
                  <div className="bg-[#FBF8F2] p-4 border border-[#E8E7DF] rounded-[2px]">
                    <p className="uppercase text-[10px] tracking-wider text-[#B98E4C] font-semibold mb-1.5">Shipped To</p>
                    <p className="font-semibold text-[#0B4A44]">{addr.recipientName}</p>
                    <p>{addr.addressLine1}</p>
                    <p>{addr.city}, {addr.state} — {addr.postalCode}</p>
                    <p>Mobile: {addr.phone}</p>
                  </div>
                  <div className="bg-[#FBF8F2] p-4 border border-[#E8E7DF] rounded-[2px]">
                    <p className="uppercase text-[10px] tracking-wider text-[#B98E4C] font-semibold mb-1.5">Payment &amp; Dispatch</p>
                    <p><strong>Method:</strong> {order.paymentMethod?.toUpperCase()}</p>
                    <p><strong>Payment:</strong> {order.paymentStatus?.toUpperCase()}</p>
                    <p><strong>Delivery:</strong> {order.fulfillmentType?.replace(/_/g, ' ').toUpperCase()}</p>
                    {order.trackingNumber && <p><strong>Tracking:</strong> {order.trackingNumber}</p>}
                  </div>
                </div>
              );
            })()}

            {/* Detailed Jewellery Itemization Table */}
            <div className="overflow-x-auto border border-[#E8E7DF] rounded-[2px]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0B4A44] text-white text-[10px] uppercase tracking-wider">
                    <th className="py-3 px-3">Jewellery Description &amp; SKU</th>
                    <th className="py-3 px-2">HSN</th>
                    <th className="py-3 px-2">Purity / Wt</th>
                    <th className="py-3 px-2 text-right">Rate / Metal</th>
                    <th className="py-3 px-2 text-right">Making</th>
                    <th className="py-3 px-2 text-right">Qty</th>
                    <th className="py-3 px-2 text-right">GST (3%)</th>
                    <th className="py-3 px-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E7DF]">
                  {(order.items || []).map((item: { id: string; productName: string; sku: string; quantity: number; unitPrice: number; taxAmount: number; totalPrice: number; appliedRateSnapshot?: string }) => {
                    const snap = item.appliedRateSnapshot ? JSON.parse(item.appliedRateSnapshot) : {};
                    return (
                      <tr key={item.id}>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-[#0B4A44]">{item.productName}</p>
                          <p className="text-[10px] text-[#7A7468]">SKU: {item.sku} • BIS HUID Certified</p>
                        </td>
                        <td className="py-3 px-2">7113</td>
                        <td className="py-3 px-2">
                          <p>{snap.purity || '22K'} {snap.metalType || 'Gold'}</p>
                          <p className="text-[10px] text-[#7A7468]">{snap.goldWeightGrams ? `${snap.goldWeightGrams}g` : '—'} {snap.diamondWeightCarats ? `+ ${snap.diamondWeightCarats}ct` : ''}</p>
                        </td>
                        <td className="py-3 px-2 text-right">
                          <p>{snap.metalValue ? formatINR(snap.metalValue) : formatINR(item.unitPrice)}</p>
                          {snap.ratePerGram && <p className="text-[10px] text-[#7A7468]">@{formatINR(snap.ratePerGram)}/g</p>}
                        </td>
                        <td className="py-3 px-2 text-right">{snap.makingCharges ? formatINR(snap.makingCharges) : '—'}</td>
                        <td className="py-3 px-2 text-right">{item.quantity}</td>
                        <td className="py-3 px-2 text-right">{formatINR(item.taxAmount)}</td>
                        <td className="py-3 px-3 text-right font-semibold text-[#0B4A44]">{formatINR(item.totalPrice)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Amount in Words + Tax Totals */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
              <div className="sm:col-span-7 bg-[#FBF8F2] border border-[#E8E7DF] p-4 space-y-2">
                <p className="text-[10px] uppercase tracking-wider text-[#B98E4C] font-semibold">Amount Chargeable (In Words)</p>
                <p className="font-serif text-base text-[#0B4A44] font-medium">{numberToIndianWords(order.totalAmount)}</p>
                <div className="pt-2 border-t border-[#E8E7DF] text-[10px] text-[#7A7468] space-y-1">
                  <p className="flex items-center gap-1.5 text-[#0B4A44] font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#B98E4C]" /> 24-Karat Transparency &amp; BIS HUID Purity Assurance
                  </p>
                  <p>15-day return &amp; lifetime exchange applicable with intact security tag and original certificate.</p>
                </div>
              </div>

              <div className="sm:col-span-5 border border-[#0B4A44]/20 p-4 space-y-1.5">
                <div className="flex justify-between"><span>Taxable Subtotal</span><span>{formatINR(order.subtotal)}</span></div>
                {order.discountAmount > 0 && <div className="flex justify-between text-[#0B4A44]"><span>Privilege Discount</span><span>-{formatINR(order.discountAmount)}</span></div>}
                <div className="flex justify-between"><span>CGST (1.5%)</span><span>{formatINR((order.taxAmount || 0) / 2)}</span></div>
                <div className="flex justify-between"><span>SGST (1.5%)</span><span>{formatINR((order.taxAmount || 0) / 2)}</span></div>
                <div className="flex justify-between"><span>Insured Shipping</span><span>{order.shippingCharge === 0 ? 'Complimentary' : formatINR(order.shippingCharge)}</span></div>
                <div className="flex justify-between text-base font-semibold text-[#0B4A44] pt-2 border-t-2 border-[#0B4A44]">
                  <span>Grand Total</span><span>{formatINR(order.totalAmount)}</span>
                </div>
              </div>
            </div>

            {/* Signatory Footer */}
            <div className="pt-6 border-t border-[#E8E7DF] flex flex-col sm:flex-row justify-between items-end gap-4 text-[10px] text-[#7A7468]">
              <div>
                <p>Subject to Bhubaneswar Jurisdiction • Computer-generated Tax Invoice</p>
                <p>Concierge: concierge@arnika-jewels.example • +91 70083 18008</p>
              </div>
              <div className="text-right">
                <p className="font-serif text-sm text-[#0B4A44] italic mb-2">For KD Gold &amp; Diamonds Pvt. Ltd.</p>
                <p className="border-t border-[#E8E7DF] pt-1 uppercase tracking-wider">Authorised Signatory</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
