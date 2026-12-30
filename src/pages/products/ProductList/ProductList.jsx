import { useMemo, useState } from 'react';
import { ShoppingBag, TrendingUp, Percent, Plus, Pencil, Trash2, SlidersHorizontal } from 'lucide-react';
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
import ProductForm from '../ProductForm/ProductForm';
import { useFactory } from '../../../contexts/FactoryContext';
import { useSettings } from '../../../contexts/SettingsContext';
import { currency, num } from '../../../lib/format';
import { stockStatus, stockTarget, marginPercent } from '../../../lib/calc';

export default function ProductList() {
  const toast = useToast();
  const {
    products: items, production, sales, stats,
    addProduct, updateProduct, deleteProduct, adjustProductStock,
  } = useFactory();
  const { config } = useSettings();

  const [search, setSearch] = useState('');
  const [flavour, setFlavour] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustDelta, setAdjustDelta] = useState('');

  const flavours = useMemo(() => ['all', ...new Set(items.map((i) => i.flavour).filter(Boolean))], [items]);

  // Live per-product produced & sold metrics
  const productMetrics = useMemo(() => {
    const map = {};
    production.forEach((b) => {
      if (!map[b.product]) map[b.product] = { produced: 0, sold: 0 };
      if (b.status === 'Completed') map[b.product].produced += Number(b.outputUnits || 0);
    });
    sales.forEach((s) => {
      (s.items || []).forEach((it) => {
        if (!map[it.product]) map[it.product] = { produced: 0, sold: 0 };
        map[it.product].sold += Number(it.qty || 0);
      });
    });
    return map;
  }, [production, sales]);

  const hiddenZeroCount = useMemo(
    () => (config.showZeroStock ? 0 : items.filter((i) => Number(i.stock) <= 0).length),
    [items, config.showZeroStock]
  );

  const filtered = useMemo(() => items.filter((i) => {
    if (!config.showZeroStock && Number(i.stock) <= 0 && statusFilter !== 'out') return false;
    const q = search.toLowerCase();
    const matchSearch = i.name.toLowerCase().includes(q) || (i.sku || '').toLowerCase().includes(q);
    const matchFlavour = flavour === 'all' || i.flavour === flavour;
    const matchStatus = statusFilter === 'all' || stockStatus(i.stock, i.reorder) === statusFilter;
    return matchSearch && matchFlavour && matchStatus;
  }), [items, search, flavour, statusFilter, config.showZeroStock]);

  const openAdd = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (item) => { setEditing(item); setFormOpen(true); };
  const closeForm = () => { setFormOpen(false); setEditing(null); };

  const handleSubmit = (payload) => {
    if (editing) {
      updateProduct(editing.id, payload);
      toast.success(`Updated "${payload.name}"`);
    } else {
      addProduct(payload);
      toast.success(`Added "${payload.name}"`);
    }
    closeForm();
  };

  const handleAdjust = (e) => {
    e.preventDefault();
    const d = Number(adjustDelta);
    if (!adjustTarget || !d) return;
    adjustProductStock(adjustTarget.id, d);
    toast.success(`Adjusted ${adjustTarget.name} by ${d > 0 ? '+' : ''}${d} ${adjustTarget.unit}`);
    setAdjustTarget(null);
    setAdjustDelta('');
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const name = deleteTarget.name;
    deleteProduct(deleteTarget.id);
    setDeleteTarget(null);
    toast.error(`Deleted "${name}"`);
  };

  const columns = [
    {
      key: 'name', label: 'Product',
      render: (r) => (
        <div className="min-w-[160px]">
          <p className="font-semibold text-cocoa-900">{r.name}</p>
          <p className="text-[11px] text-cocoa-400 num">{r.sku} · {r.flavour} · {r.size}</p>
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
              <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      },
    },
    {
      key: 'flow', label: 'Prod / Sold', nowrap: true,
      render: (r) => {
        const m = productMetrics[r.name] || { produced: 0, sold: 0 };
        return (
          <span className="num text-xs text-cocoa-600">
            <span className="text-mint-600">+{num(m.produced)}</span> / <span className="text-berry-600">-{num(m.sold)}</span>
          </span>
        );
      },
    },
    { key: 'price', label: 'Price', nowrap: true, render: (r) => <span className="num font-medium">{currency(r.price, config.currency)}</span> },
    { key: 'cost', label: 'Cost', nowrap: true, render: (r) => <span className="num text-cocoa-600">{currency(r.cost, config.currency)}</span> },
    {
      key: 'margin', label: 'Margin', nowrap: true,
      render: (r) => {
        const m = marginPercent(r.price, r.cost);
        return <Pill color={m >= 40 ? 'mint' : m >= 25 ? 'mango' : 'chili'}><span className="num">{m}%</span></Pill>;
      },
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
      key: 'actions', label: '', align: 'right', nowrap: true,
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => { setAdjustTarget(r); setAdjustDelta('10'); }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-cocoa-700 bg-cream-100 hover:bg-cream-200 transition-colors cursor-pointer"
          >
            <SlidersHorizontal size={11} /> Adjust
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
    const m = marginPercent(r.price, r.cost);
    const flow = productMetrics[r.name] || { produced: 0, sold: 0 };
    return (
      <div className="glass-surface rounded-xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold text-cocoa-900 truncate">{r.name}</p>
            <p className="text-xs text-cocoa-400 num">{r.sku} · {r.flavour} · {r.size}</p>
          </div>
          <Pill color={s === 'ok' ? 'mint' : s === 'low' ? 'mango' : 'chili'}>
            {s === 'ok' ? 'In Stock' : s === 'low' ? 'Low' : 'Out'}
          </Pill>
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs bg-cream-50 rounded-lg p-2.5 border border-cream-200/70">
          <div>
            <p className="text-[10px] uppercase text-cocoa-400">Stock</p>
            <p className="num font-semibold">{num(r.stock)} {r.unit}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-cocoa-400">Price</p>
            <p className="num font-semibold">{currency(r.price, config.currency)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-cocoa-400">Margin</p>
            <p className="num font-semibold text-mint-600">{m}%</p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] num text-cocoa-400">+{num(flow.produced)} prod / -{num(flow.sold)} sold</span>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => { setAdjustTarget(r); setAdjustDelta('10'); }}>Adjust</Button>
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
        title="Products"
        subtitle={`${items.length} SKUs · auto-updated by production batches & sales orders`}
        actions={<Button onClick={openAdd}><Plus size={15} /> Add Product</Button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Stock Value (Cost)" value={currency(stats.productStockValue, config.currency)} sub={`${items.length} active SKUs`} icon={ShoppingBag} tone="plum" />
        <StatCard label="Potential Revenue" value={currency(stats.productPotentialRevenue, config.currency)} sub="If all stock sold" icon={TrendingUp} tone="berry" valueTone="berry" delay={0.05} />
        <StatCard label="Average Margin" value={`${stats.avgMargin}%`} sub="Selling vs cost price" icon={Percent} tone="mint" valueTone="mint" delay={0.1} />
      </div>

      {hiddenZeroCount > 0 && (
        <div className="mb-4 px-4 py-2.5 rounded-lg bg-mango-50 border border-mango-500/20 text-xs text-mango-600">
          {hiddenZeroCount} out-of-stock SKU{hiddenZeroCount > 1 ? 's are' : ' is'} hidden by Settings → Show zero-stock items.
        </div>
      )}

      <div className="glass-surface rounded-xl p-3.5 mb-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input placeholder="Search by name or SKU..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <Dropdown
          options={flavours.map((f) => ({ value: f, label: f === 'all' ? 'All flavours' : f }))}
          value={flavour}
          onChange={setFlavour}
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
        emptyText="No products match your filters."
      />

      <Modal open={formOpen} onClose={closeForm} title={editing ? 'Edit Product' : 'Add Product'} size="lg">
        <ProductForm key={editing?.id || 'new'} initial={editing} onSubmit={handleSubmit} onCancel={closeForm} />
      </Modal>

      <Modal open={!!adjustTarget} onClose={() => setAdjustTarget(null)} title={`Adjust ${adjustTarget?.name || ''}`} size="sm">
        {adjustTarget && (
          <form onSubmit={handleAdjust} className="space-y-4">
            <p className="text-xs text-cocoa-400">
              Current stock: <strong className="num text-cocoa-900">{num(adjustTarget.stock)} {adjustTarget.unit}</strong>. Enter a positive number to add or negative to deduct.
            </p>
            <Input
              label={`Quantity change (${adjustTarget.unit})`}
              type="number"
              required
              value={adjustDelta}
              onChange={(e) => setAdjustDelta(e.target.value)}
              placeholder="e.g. 50 or -10"
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-cream-200">
              <Button type="button" variant="secondary" onClick={() => setAdjustTarget(null)}>Cancel</Button>
              <Button type="submit">Apply Adjustment</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        tone="danger"
        title="Delete product SKU?"
        subject={deleteTarget ? `${deleteTarget.name} (${deleteTarget.sku})` : ''}
        description="This removes the product from your active catalogue and stock valuation. Existing invoices and batch history stay intact."
        confirmLabel="Delete product"
      />
    </>
  );
}
