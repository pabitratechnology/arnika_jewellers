import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, formatINR } from '../services/api';
import { DashboardLayout } from '../layouts/DashboardLayout';

const TABS = [
  { id: 'inventory', label: 'Vault Inventory' },
  { id: 'movements', label: 'Movement History' },
  { id: 'po', label: 'Suppliers & POs' },
];

export function WarehouseDashboard() {
  const [tab, setTab] = useState('inventory');
  const [lowOnly, setLowOnly] = useState(false);
  const [adjustQty, setAdjustQty] = useState<Record<string, number>>({});

  const { data: inventory = [], refetch: refetchInv } = useQuery<Array<{ id: string; productName: string; sku: string; locationType: string; quantityAvailable: number; quantityReserved: number; reorderLevel: number }>>({
    queryKey: ['wh-inventory', lowOnly],
    queryFn: async () => (await api.get(`/inventory${lowOnly ? '?lowStock=true' : ''}`)).data.data,
  });

  const { data: movements = [] } = useQuery<Array<{ id: string; movementType: string; quantity: number; notes?: string; createdAt: string }>>({
    queryKey: ['wh-movements'],
    queryFn: async () => (await api.get('/inventory/movements')).data.data,
  });

  const { data: suppliers = [] } = useQuery<Array<{ id: string; name: string; code: string; phone: string }>>({
    queryKey: ['wh-suppliers'],
    queryFn: async () => (await api.get('/suppliers')).data.data,
  });

  const { data: pos = [] } = useQuery<Array<{ id: string; poNumber: string; status: string; totalAmount: number }>>({
    queryKey: ['wh-pos'],
    queryFn: async () => (await api.get('/purchase-orders')).data.data,
  });

  return (
    <DashboardLayout title="Central Vault & Warehouse" roleLabel="Warehouse Manager" tabs={TABS} activeTab={tab} onTabChange={setTab}>
      {tab === 'inventory' && (
        <div className="bg-white border border-[#E8E7DF] p-6 overflow-x-auto space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-serif text-2xl text-[#0B4A44]">Stock Ledger ({inventory.length})</h2>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />
              <span>Show Low-Stock Alerts Only</span>
            </label>
          </div>
          <table className="w-full text-xs text-left min-w-[680px]">
            <thead><tr className="border-b border-[#E8E7DF]"><th className="py-2">SKU</th><th>Product</th><th>Location</th><th>Avail</th><th>Reserved</th><th>Actions</th></tr></thead>
            <tbody className="divide-y divide-[#E8E7DF]">
              {inventory.map((i) => (
                <tr key={i.id} className={i.quantityAvailable <= i.reorderLevel ? 'bg-[#FBF8F2]' : ''}>
                  <td className="py-2.5 font-medium text-[#0B4A44]">{i.sku}</td>
                  <td>{i.productName}</td>
                  <td className="uppercase">{i.locationType}</td>
                  <td>{i.quantityAvailable}</td>
                  <td>{i.quantityReserved}</td>
                  <td className="flex items-center gap-2 py-2">
                    <input
                      type="number"
                      min={1}
                      value={adjustQty[i.id] || 5}
                      onChange={(e) => setAdjustQty({ ...adjustQty, [i.id]: Number(e.target.value) })}
                      className="w-16 border border-[#E8E7DF] p-1"
                    />
                    <button
                      onClick={async () => {
                        await api.post('/inventory/adjust', { inventoryId: i.id, movementType: 'inward', quantity: adjustQty[i.id] || 5, notes: 'Warehouse restock' });
                        refetchInv();
                      }}
                      className="btn-primary py-1 px-2 text-[10px]"
                    >
                      + Inward
                    </button>
                    <button
                      onClick={async () => {
                        await api.post('/inventory/adjust', { inventoryId: i.id, movementType: 'outward', quantity: 1, notes: 'Manual outward' });
                        refetchInv();
                      }}
                      className="btn-outline py-1 px-2 text-[10px]"
                    >
                      -1 Out
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'movements' && (
        <div className="bg-white border border-[#E8E7DF] p-6 space-y-2 text-xs">
          {movements.map((m) => (
            <div key={m.id} className="flex justify-between py-2 border-b border-[#E8E7DF]">
              <span><strong className="uppercase text-[#0B4A44]">{m.movementType}</strong> ({m.quantity}) — {m.notes || 'System'}</span>
              <span className="text-[#75817C]">{m.createdAt}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'po' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E8E7DF] p-6 space-y-2 text-xs">
            <h3 className="font-serif text-2xl text-[#0B4A44] mb-2">Approved Suppliers</h3>
            {suppliers.map((s) => (
              <div key={s.id} className="py-2 border-b border-[#E8E7DF]">
                <strong>{s.name}</strong> ({s.code}) • {s.phone}
              </div>
            ))}
          </div>
          <div className="bg-white border border-[#E8E7DF] p-6 space-y-2 text-xs">
            <h3 className="font-serif text-2xl text-[#0B4A44] mb-2">Purchase Orders</h3>
            {pos.map((p) => (
              <div key={p.id} className="py-2 border-b border-[#E8E7DF] flex justify-between">
                <span><strong>{p.poNumber}</strong> ({p.status})</span>
                <span>{formatINR(p.totalAmount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
