import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, formatINR } from '../services/api';
import { DashboardLayout } from '../layouts/DashboardLayout';

const TABS = [{ id: 'deliveries', label: 'Assigned Deliveries' }];

export function DeliveryDashboard() {
  const [tab, setTab] = useState('deliveries');
  const [otpMap, setOtpMap] = useState<Record<string, string>>({});

  const { data: assignments = [], refetch } = useQuery<Array<{ id: string; status: string; order?: { orderNumber: string; totalAmount: number; shippingAddressSnapshot: string } }>>({
    queryKey: ['delivery-assignments'],
    queryFn: async () => (await api.get('/delivery/assignments')).data.data,
  });

  return (
    <DashboardLayout title="Insured Delivery Panel" roleLabel="Courier Partner" tabs={TABS} activeTab={tab} onTabChange={setTab}>
      <div className="space-y-4">
        {assignments.length === 0 ? (
          <div className="bg-white border border-[#E8E7DF] p-8 text-xs">No active deliveries assigned.</div>
        ) : (
          assignments.map((d) => {
            const addr = d.order?.shippingAddressSnapshot ? JSON.parse(d.order.shippingAddressSnapshot) : {};
            return (
              <div key={d.id} className="bg-white border border-[#E8E7DF] p-6 space-y-3 text-xs">
                <div className="flex justify-between items-center">
                  <strong className="text-sm">{d.order?.orderNumber}</strong>
                  <span className="uppercase px-2.5 py-1 bg-[#FBF8F2] border border-[#E8E7DF]">{d.status.replace(/_/g, ' ')}</span>
                </div>
                <p>{addr.recipientName} • {addr.addressLine1}, {addr.city} — {addr.postalCode}</p>
                <p>Order Value: <strong>{formatINR(d.order?.totalAmount || 0)}</strong></p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <button onClick={async () => { await api.patch(`/delivery/assignments/${d.id}/status`, { status: 'out_for_delivery' }); refetch(); }} className="btn-outline py-1.5 px-3">
                    Out for Delivery
                  </button>
                  <input
                    placeholder="Customer OTP"
                    value={otpMap[d.id] || ''}
                    onChange={(e) => setOtpMap({ ...otpMap, [d.id]: e.target.value })}
                    className="border border-[#E8E7DF] px-3 py-1.5 w-28"
                  />
                  <button onClick={async () => { await api.patch(`/delivery/assignments/${d.id}/status`, { status: 'delivered', otp: otpMap[d.id] }); refetch(); }} className="btn-primary py-1.5 px-3">
                    Verify OTP & Deliver
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </DashboardLayout>
  );
}
