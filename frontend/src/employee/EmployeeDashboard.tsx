import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Printer } from 'lucide-react';
import { api, formatINR } from '../services/api';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { InvoiceModal } from '../components/order/InvoiceModal';

const TABS = [
  { id: 'orders', label: 'Order Packing & Bills' },
  { id: 'attendance', label: 'Attendance & Shift' },
  { id: 'tasks', label: 'My Tasks' },
];

export function EmployeeDashboard() {
  const [tab, setTab] = useState('orders');
  const [invoiceOrderId, setInvoiceOrderId] = useState<string | null>(null);

  const { data: attendance = [], refetch: refetchAtt } = useQuery<Array<{ id: string; date: string; checkInAt: string; checkOutAt?: string; status: string }>>({
    queryKey: ['emp-attendance'],
    queryFn: async () => (await api.get('/employee/attendance')).data.data,
  });

  const { data: tasks = [], refetch: refetchTasks } = useQuery<Array<{ id: string; title: string; priority: string; status: string }>>({
    queryKey: ['emp-tasks'],
    queryFn: async () => (await api.get('/employee/tasks')).data.data,
  });

  const { data: orders = [], refetch: refetchOrders } = useQuery<Array<{ id: string; orderNumber: string; customerName?: string; status: string; totalAmount: number }>>({
    queryKey: ['emp-orders'],
    queryFn: async () => (await api.get('/orders')).data.data,
  });

  return (
    <DashboardLayout title="Employee Workspace" roleLabel="Client Concierge & Fulfilment" tabs={TABS} activeTab={tab} onTabChange={setTab}>
      {tab === 'orders' && (
        <div className="bg-white border border-[#E8E7DF] p-6 space-y-3 text-xs">
          <h2 className="font-serif text-2xl text-[#0B4A44] mb-2">Assigned &amp; Active Orders ({orders.length})</h2>
          {orders.map((o) => (
            <div key={o.id} className="flex flex-wrap justify-between items-center py-3 border-b border-[#E8E7DF] gap-2">
              <div>
                <strong className="text-[#0B4A44]">{o.orderNumber}</strong> {o.customerName ? `— ${o.customerName}` : ''} • {formatINR(o.totalAmount)}
                <span className="ml-2 uppercase text-[10px] px-2 py-0.5 bg-[#FBF8F2] border border-[#E8E7DF]">{o.status.replace(/_/g, ' ')}</span>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setInvoiceOrderId(o.id)} className="btn-outline py-1 px-3 text-[10px] inline-flex items-center gap-1">
                  <Printer className="w-3 h-3" /> Print Bill
                </button>
                <button onClick={async () => { await api.patch(`/orders/${o.id}/status`, { status: 'packed' }); refetchOrders(); }} className="btn-primary py-1 px-3 text-[10px]">
                  Mark Packed
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'attendance' && (
        <div className="bg-white border border-[#E8E7DF] p-6 space-y-6">
          <div className="flex gap-3">
            <button onClick={async () => { await api.post('/employee/attendance/check-in'); refetchAtt(); }} className="btn-primary">Check In Today</button>
            <button onClick={async () => { await api.post('/employee/attendance/check-out'); refetchAtt(); }} className="btn-outline">Check Out</button>
          </div>
          <div className="divide-y divide-[#E8E7DF] text-xs">
            {attendance.map((a) => (
              <div key={a.id} className="py-2.5 flex justify-between">
                <span>{a.date} ({a.status})</span>
                <span>In: {a.checkInAt?.slice(11, 16)} {a.checkOutAt ? `• Out: ${a.checkOutAt.slice(11, 16)}` : ''}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'tasks' && (
        <div className="bg-white border border-[#E8E7DF] p-6 space-y-3 text-xs">
          {tasks.length === 0 ? <p>No tasks assigned right now.</p> : tasks.map((t) => (
            <div key={t.id} className="flex justify-between items-center py-2 border-b border-[#E8E7DF]">
              <div><strong>{t.title}</strong> <span className="text-[#B99A62] uppercase ml-2">[{t.priority}]</span></div>
              {t.status !== 'completed' && (
                <button onClick={async () => { await api.patch(`/employee/tasks/${t.id}`, { status: 'completed' }); refetchTasks(); }} className="btn-primary py-1 px-3 text-[10px]">
                  Complete
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {invoiceOrderId && <InvoiceModal orderId={invoiceOrderId} onClose={() => setInvoiceOrderId(null)} />}
    </DashboardLayout>
  );
}
