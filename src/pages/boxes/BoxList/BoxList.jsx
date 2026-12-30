import { useMemo, useState } from 'react';
import { Boxes, AlertTriangle, Plus, Pencil, Trash2, ArrowUpCircle } from 'lucide-react';
import PageHeader from '../../../components/layout/PageHeader';
import Button from '../../../components/ui/Button';
import Pill from '../../../components/ui/Pill';
import Input from '../../../components/ui/Input';
import Dropdown from '../../../components/ui/Dropdown';
import Table from '../../../components/ui/Table';
import Modal from '../../../components/ui/Modal';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import StatCard from '../../../components/ui/StatCard';
import { useToast } from '../../../components/ui/Toast';
import BoxForm from '../BoxForm/BoxForm';
import { useFactory } from '../../../contexts/FactoryContext';
import { useSettings } from '../../../contexts/SettingsContext';
import { currency, num } from '../../../lib/format';
import { stockStatus, stockTarget } from '../../../lib/calc';

function StockBar({ stock, reorder, buffer }) {
  const target = stockTarget(reorder, buffer);
  const pct = Math.min(Math.round((Number(stock) / target) * 100), 100);
  const status = stockStatus(stock, reorder);
  const color = status === 'ok' ? 'bg-mint-500' : status === 'low' ? 'bg-mango-500' : 'bg-chili-500';
  return (
    <div className="min-w-[120px]">
      <div className="h-1.5 rounded-full bg-cream-200 overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <p className="text-[10px] text-cocoa-400 mt-1 num">{num(stock)} / {num(target)} target</p>
    </div>
  );
}

export default function BoxList() {
  const toast = useToast();
  const { boxes: items, production, sales, stats, addBox, updateBox, deleteBox, restockBox } = useFactory();
  const { config } = useSettings();

  const [search, setSearch] = useState('');
  const [material, setMaterial] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [restockTarget, setRestockTarget] = useState(null);
  const [restockQty, setRestockQty] = useState('');

  const materials = useMemo(() => ['all', ...new Set(items.map((i) => i.material).filter(Boolean))], [items]);

  const usageByBox = useMemo(() => {
    const map = {};
    production.forEach((b) => {
      if (b.packagingId && b.packagingQty > 0) {
        map[b.packagingId] = (map[b.packagingId] || 0) + Number(b.packagingQty);
      }
    });
    sales.forEach((s) => {
      if (s.boxUsedId && s.boxUsedQty > 0) {
        map[s.boxUsedId] = (map[s.boxUsedId] || 0) + Number(s.boxUsedQty);
      }
    });
    return map;
  }, [production, sales]);

  const filtered = useMemo(() => items.filter((i) => {
    if (!config.showZeroStock && Number(i.stock) <= 0 && statusFilter !== 'out') return false;
    const q = search.toLowerCase();
    const matchSearch =
      (i.name || '').toLowerCase().includes(q) ||
      (i.size || '').toLowerCase().includes(q) ||
      (i.type || '').toLowerCase().includes(q);
    const matchMat = material === 'all' || i.material === material;
    const matchStatus = statusFilter === 'all' || stockStatus(i.stock, i.reorder) === statusFilter;
    return matchSearch && matchMat && matchStatus;
  }), [items, search, material, statusFilter, config.showZeroStock]);

  const totalBoxes = items.reduce((s, i) => s + Number(i.stock || 0), 0);
  const lowCount = items.filter((i) => stockStatus(i.stock, i.reorder) !== 'ok').length;

  const openAdd = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (item) => { setEditing(item); setFormOpen(true); };
  const closeForm = () => { setFormOpen(false); setEditing(null); };

  const handleSubmit = (payload) => {
    if (editing) {
      updateBox(editing.id, payload);
      toast.success(`Updated "${payload.name}"`);
    } else {
      addBox(payload);
      toast.success(`Added "${payload.name}"`);
    }
    closeForm();
  };

  const handleRestock = (e) => {
    e.preventDefault();
    if (!restockTarget || Number(restockQty) <= 0) return;
    restockBox(restockTarget.id, Number(restockQty));
    toast.success(`Restocked +${num(restockQty)} ${restockTarget.name}`);
    setRestockTarget(null);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const name = deleteTarget.name;
    deleteBox(deleteTarget.id);
    setDeleteTarget(null);
    toast.error(`Deleted "${name}"`);
  };

  const columns = [
    {
      key: 'name', label: 'Packaging',
      render: (r) => (
        <div className="min-w-[165px]">
          <p className="font-semibold text-cocoa-900">{r.name}</p>
          <p className="text-[11px] text-cocoa-400">{r.type} · {r.material} · holds {r.capacity}</p>
        </div>
      ),
    },
    { key: 'stock', label: 'Stock', nowrap: true, render: (r) => <span className="num font-medium">{num(r.stock)} pcs</span> },
    {
      key: 'level', label: 'Target Level',
      render: (r) => <StockBar stock={r.stock} reorder={r.reorder} buffer={config.lowStockBuffer} />,
    },
    {
      key: 'used', label: 'Used in Ops', nowrap: true,
      render: (r) => <span className="num text-xs text-cocoa-600">{num(usageByBox[r.id] || 0)} pcs</span>,
    },
    { key: 'cost', label: 'Unit Cost', nowrap: true, render: (r) => <span className="num text-cocoa-600">{currency(r.cost, config.currency)}</span> },
    { key: 'value', label: 'Total Value', nowrap: true, render: (r) => <span className="num font-semibold">{currency(r.stock * r.cost, config.currency)}</span> },
    {
      key: 'status', label: 'Status', nowrap: true,
      render: (r) => {
        const s = stockStatus(r.stock, r.reorder);
        return <Pill color={s === 'ok' ? 'mint' : s === 'low' ? 'mango' : 'chili'}>{s === 'ok' ? 'In Stock' : s === 'low' ? 'Low' : 'Out'}</Pill>;
      },
    },
    {
      key: 'actions', label: '', align: 'right', nowrap: true,
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => { setRestockTarget(r); setRestockQty(String(Math.max(r.reorder * 2 - r.stock, 50))); }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-mint-600 bg-mint-50 hover:bg-mint-100 transition-colors cursor-pointer"
          >
            <ArrowUpCircle size={12} /> Restock
          </button>
          <button
            type="button"
            onClick={() => openEdit(r)}
            className="p-1.5 rounded-md text-cocoa-600 hover:bg-cream-200 transition-colors cursor-pointer"
            aria-label={`Edit ${r.name}`}
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            className="p-1.5 rounded-md text-chili-500 hover:bg-chili-100 transition-colors cursor-pointer"
            aria-label={`Delete ${r.name}`}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  const renderMobileCard = (r) => {
    const s = stockStatus(r.stock, r.reorder);
    return (
      <div className="glass-surface rounded-xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold text-cocoa-900 truncate">{r.name}</p>
            <p className="text-xs text-cocoa-400">{r.material} · {r.size} · holds {r.capacity}</p>
          </div>
          <Pill color={s === 'ok' ? 'mint' : s === 'low' ? 'mango' : 'chili'}>{s === 'ok' ? 'In Stock' : s === 'low' ? 'Low' : 'Out'}</Pill>
        </div>
        <StockBar stock={r.stock} reorder={r.reorder} buffer={config.lowStockBuffer} />
        <div className="flex items-center justify-between pt-1">
          <span className="num text-xs font-semibold text-cocoa-900">{currency(r.stock * r.cost, config.currency)}</span>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="mint" onClick={() => { setRestockTarget(r); setRestockQty(String(Math.max(r.reorder * 2 - r.stock, 50))); }}>Restock</Button>
            <Button size="sm" variant="secondary" onClick={() => openEdit(r)}>Edit</Button>
            <Button size="sm" variant="ghost" className="text-chili-500" aria-label={`Delete ${r.name}`} onClick={() => setDeleteTarget(r)}>
              <Trash2 size={13} />
            </Button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <PageHeader
        title="Boxes & Packaging"
        subtitle={`${items.length} types · ${num(totalBoxes)} packs in stock · auto-deducted by production & dispatch`}
        actions={<Button onClick={openAdd}><Plus size={15} /> Add Box</Button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Packaging Value" value={currency(stats.packagingValue, config.currency)} sub={`${items.length} types`} icon={Boxes} tone="mango" />
        <StatCard label="Total Packs" value={num(totalBoxes)} sub="Empty stock ready" icon={Boxes} tone="berry" valueTone="berry" delay={0.05} />
        <StatCard label="Low Stock Types" value={num(lowCount)} sub="Need reorder" icon={AlertTriangle} tone={lowCount > 0 ? 'chili' : 'mint'} valueTone={lowCount > 0 ? 'chili' : 'mint'} delay={0.1} />
      </div>

      <div className="glass-surface rounded-xl p-3.5 mb-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input placeholder="Search by name, type, or size..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <Dropdown
          options={materials.map((m) => ({ value: m, label: m === 'all' ? 'All materials' : m }))}
          value={material}
          onChange={setMaterial}
        />
        <Dropdown
          options={[
            { value: 'all', label: 'All stock status' },
            { value: 'ok', label: 'In Stock' },
            { value: 'low', label: 'Low Stock' },
            { value: 'out', label: 'Out of Stock' },
          ]}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </div>

      <Table
        columns={columns}
        data={filtered}
        renderMobileCard={renderMobileCard}
        emptyText="No box types match your filters."
      />

      <Modal open={formOpen} onClose={closeForm} title={editing ? 'Edit Packaging' : 'Add Packaging'} size="lg">
        <BoxForm key={editing?.id || 'new'} initial={editing} onSubmit={handleSubmit} onCancel={closeForm} />
      </Modal>

      <Modal open={!!restockTarget} onClose={() => setRestockTarget(null)} title={`Restock ${restockTarget?.name || ''}`} size="sm">
        {restockTarget && (
          <form onSubmit={handleRestock} className="space-y-4">
            <p className="text-xs text-cocoa-400">
              Current stock: <strong className="num text-cocoa-900">{num(restockTarget.stock)} pcs</strong>.
            </p>
            <Input
              label="Quantity to add (pcs)"
              type="number"
              min="1"
              required
              value={restockQty}
              onChange={(e) => setRestockQty(e.target.value)}
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-cream-200">
              <Button type="button" variant="secondary" onClick={() => setRestockTarget(null)}>Cancel</Button>
              <Button type="submit" variant="mint">Add Packs</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        tone="danger"
        title="Delete packaging type?"
        subject={deleteTarget ? `${deleteTarget.name} · ${num(deleteTarget.stock)} pcs` : ''}
        description="This packaging item will be removed from stock tracking and dropdown selectors."
        confirmLabel="Delete packaging"
      />
    </>
  );
}
