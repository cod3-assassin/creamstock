import { useMemo, useState } from 'react';
import { Package, AlertTriangle, Clock, Plus, Pencil, Trash2, ArrowUpCircle } from 'lucide-react';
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
import RawMaterialForm from '../RawMaterialForm/RawMaterialForm';
import { useFactory } from '../../../contexts/FactoryContext';
import { useSettings } from '../../../contexts/SettingsContext';
import { currency, num, date, daysLeft } from '../../../lib/format';
import { stockStatus, stockValue, stockTarget } from '../../../lib/calc';

export default function RawMaterialList() {
  const toast = useToast();
  const { rawMaterials: items, addRawMaterial, updateRawMaterial, deleteRawMaterial, restockRawMaterial } = useFactory();
  const { config } = useSettings();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [restockTarget, setRestockTarget] = useState(null);
  const [restockQty, setRestockQty] = useState('');
  const [restockCost, setRestockCost] = useState('');

  const categories = useMemo(() => ['all', ...new Set(items.map((i) => i.category).filter(Boolean))], [items]);

  const hiddenZeroCount = useMemo(
    () => (config.showZeroStock ? 0 : items.filter((i) => Number(i.stock) <= 0).length),
    [items, config.showZeroStock]
  );

  const filtered = useMemo(() => items.filter((i) => {
    if (!config.showZeroStock && Number(i.stock) <= 0 && statusFilter !== 'out') return false;
    const q = search.toLowerCase();
    const matchSearch =
      i.name.toLowerCase().includes(q) ||
      (i.supplier || '').toLowerCase().includes(q) ||
      (i.location || '').toLowerCase().includes(q);
    const matchCat = category === 'all' || i.category === category;
    const matchStatus = statusFilter === 'all' || stockStatus(i.stock, i.reorder) === statusFilter;
    return matchSearch && matchCat && matchStatus;
  }), [items, search, category, statusFilter, config.showZeroStock]);

  const totalValue = items.reduce((s, i) => s + stockValue(i.stock, i.unitCost), 0);
  const lowCount = items.filter((i) => stockStatus(i.stock, i.reorder) !== 'ok').length;
  const expiringCount = items.filter((i) => {
    const d = daysLeft(i.expiry);
    return d !== null && d <= 21;
  }).length;

  const openAdd = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (item) => { setEditing(item); setFormOpen(true); };
  const closeForm = () => { setFormOpen(false); setEditing(null); };

  const openRestock = (item) => {
    setRestockTarget(item);
    setRestockQty(String(Math.max(item.reorder * 2 - item.stock, item.reorder || 10)));
    setRestockCost(String(item.unitCost));
  };

  const handleRestock = (e) => {
    e.preventDefault();
    if (!restockTarget || Number(restockQty) <= 0) return;
    restockRawMaterial(restockTarget.id, Number(restockQty), restockCost);
    toast.success(`Restocked +${num(restockQty)} ${restockTarget.unit} of ${restockTarget.name}`);
    setRestockTarget(null);
  };

  const handleSubmit = (payload) => {
    if (editing) {
      updateRawMaterial(editing.id, payload);
      toast.success(`Updated "${payload.name}"`);
    } else {
      addRawMaterial(payload);
      toast.success(`Added "${payload.name}"`);
    }
    closeForm();
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const name = deleteTarget.name;
    deleteRawMaterial(deleteTarget.id);
    setDeleteTarget(null);
    toast.error(`Deleted "${name}"`);
  };

  const columns = [
    {
      key: 'name', label: 'Material',
      render: (r) => (
        <div className="min-w-[160px]">
          <p className="font-medium text-cocoa-900">{r.name}</p>
          <p className="text-[11px] text-cocoa-400">
            {r.category} · {r.supplier || 'No supplier'}
            {r.location ? ` · ${r.location}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'stock', label: 'Stock Level',
      render: (r) => {
        const target = stockTarget(r.reorder, config.lowStockBuffer);
        const pct = Math.min(Math.round((Number(r.stock) / target) * 100), 100);
        const s = stockStatus(r.stock, r.reorder);
        const barColor = s === 'ok' ? 'bg-mint-500' : s === 'low' ? 'bg-mango-500' : 'bg-chili-500';
        return (
          <div className="min-w-[120px]">
            <p className="num text-xs font-medium text-cocoa-900">
              {num(r.stock)} {r.unit}
              <span className="text-cocoa-400 font-normal"> / {num(r.reorder)} min</span>
            </p>
            <div className="h-1.5 w-full rounded-full bg-cream-200 overflow-hidden mt-1">
              <div className={`h-full rounded-full ${barColor} transition-all`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      },
    },
    {
      key: 'unitCost', label: 'Unit Cost', nowrap: true,
      render: (r) => <span className="num text-cocoa-600">{currency(r.unitCost, config.currency)}</span>,
    },
    {
      key: 'value', label: 'Total Value', nowrap: true,
      render: (r) => <span className="num font-semibold text-cocoa-900">{currency(stockValue(r.stock, r.unitCost), config.currency)}</span>,
    },
    {
      key: 'status', label: 'Status', nowrap: true,
      render: (r) => {
        const s = stockStatus(r.stock, r.reorder);
        return (
          <Pill color={s === 'ok' ? 'mint' : s === 'low' ? 'mango' : 'chili'}>
            {s === 'ok' ? 'In Stock' : s === 'low' ? 'Low' : 'Out'}
          </Pill>
        );
      },
    },
    {
      key: 'expiry', label: 'Expiry', nowrap: true,
      render: (r) => {
        const d = daysLeft(r.expiry);
        return (
          <div>
            <span className="num text-xs text-cocoa-600">{date(r.expiry, config.dateFormat)}</span>
            {d !== null && d <= 21 && (
              <p className={`text-[10px] font-medium ${d <= 7 ? 'text-chili-600' : 'text-mango-600'}`}>
                {d <= 0 ? 'Expired' : `${d}d left`}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: 'actions', label: '', align: 'right', nowrap: true,
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => openRestock(r)}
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
    const d = daysLeft(r.expiry);
    return (
      <div className="glass-surface rounded-xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold text-cocoa-900 truncate">{r.name}</p>
            <p className="text-xs text-cocoa-400">{r.category} · {r.supplier || 'No supplier'}</p>
          </div>
          <Pill color={s === 'ok' ? 'mint' : s === 'low' ? 'mango' : 'chili'}>
            {s === 'ok' ? 'In Stock' : s === 'low' ? 'Low' : 'Out'}
          </Pill>
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs bg-cream-50 rounded-lg p-2.5 border border-cream-200/70">
          <div>
            <p className="text-[10px] uppercase text-cocoa-400">Stock</p>
            <p className="num font-semibold text-cocoa-900">{num(r.stock)} {r.unit}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-cocoa-400">Value</p>
            <p className="num font-semibold text-cocoa-900">{currency(stockValue(r.stock, r.unitCost), config.currency)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-cocoa-400">Expiry</p>
            <p className={`num font-medium ${d !== null && d <= 7 ? 'text-chili-600' : 'text-cocoa-700'}`}>
              {date(r.expiry, config.dateFormat)}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-cocoa-400">{r.location || 'Unassigned'}</span>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="mint" onClick={() => openRestock(r)}>Restock</Button>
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
        title="Raw Materials"
        subtitle={`${items.length} ingredients tracked · synced with suppliers, storage & production`}
        actions={<Button onClick={openAdd}><Plus size={15} /> Add Material</Button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Inventory Value" value={currency(totalValue, config.currency)} sub={`${items.length} materials`} icon={Package} tone="berry" />
        <StatCard label="Low / Out of Stock" value={num(lowCount)} sub="Below reorder level" icon={AlertTriangle} tone={lowCount > 0 ? 'chili' : 'mint'} valueTone={lowCount > 0 ? 'chili' : 'mint'} delay={0.05} />
        <StatCard label="Expiring Within 21d" value={num(expiringCount)} sub="Check cold rooms" icon={Clock} tone={expiringCount > 0 ? 'mango' : 'mint'} valueTone={expiringCount > 0 ? 'mango' : 'cocoa'} delay={0.1} />
      </div>

      {hiddenZeroCount > 0 && (
        <div className="mb-4 px-4 py-2.5 rounded-lg bg-mango-50 border border-mango-500/20 text-xs text-mango-600">
          {hiddenZeroCount} out-of-stock item{hiddenZeroCount > 1 ? 's are' : ' is'} hidden by Settings → Show zero-stock items.
        </div>
      )}

      <div className="glass-surface rounded-xl p-3.5 mb-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input placeholder="Search material, supplier, or room..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <Dropdown
          options={categories.map((c) => ({ value: c, label: c === 'all' ? 'All categories' : c }))}
          value={category}
          onChange={setCategory}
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
        emptyText="No raw materials match your filters."
      />

      <Modal open={formOpen} onClose={closeForm} title={editing ? 'Edit Raw Material' : 'Add Raw Material'} size="lg">
        <RawMaterialForm key={editing?.id || 'new'} initial={editing} onSubmit={handleSubmit} onCancel={closeForm} />
      </Modal>

      <Modal
        open={!!restockTarget}
        onClose={() => setRestockTarget(null)}
        title={`Restock ${restockTarget?.name || ''}`}
        size="sm"
      >
        {restockTarget && (
          <form onSubmit={handleRestock} className="space-y-4">
            <p className="text-xs text-cocoa-400">
              Current stock: <strong className="num text-cocoa-900">{num(restockTarget.stock)} {restockTarget.unit}</strong> (reorder at {num(restockTarget.reorder)}).
            </p>
            <Input
              label={`Quantity to add (${restockTarget.unit})`}
              type="number"
              min="1"
              step="0.1"
              required
              value={restockQty}
              onChange={(e) => setRestockQty(e.target.value)}
            />
            <Input
              label={`Unit cost (${config.currency})`}
              type="number"
              min="0"
              step="0.01"
              value={restockCost}
              onChange={(e) => setRestockCost(e.target.value)}
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-cream-200">
              <Button type="button" variant="secondary" onClick={() => setRestockTarget(null)}>Cancel</Button>
              <Button type="submit" variant="mint">Add Stock</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        tone="danger"
        title="Delete raw material?"
        subject={deleteTarget ? `${deleteTarget.name} · ${num(deleteTarget.stock)} ${deleteTarget.unit}` : ''}
        description="This removes the ingredient permanently from your inventory list and stock value totals."
        confirmLabel="Delete material"
      />
    </>
  );
}
