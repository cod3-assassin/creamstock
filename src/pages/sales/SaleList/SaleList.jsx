import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  TrendingUp, Clock, CheckCircle2, Truck, Plus, Pencil, Trash2, FileText,
} from 'lucide-react';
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
import SaleForm from '../SaleForm/SaleForm';
import { useFactory } from '../../../contexts/FactoryContext';
import { useSettings } from '../../../contexts/SettingsContext';
import { currency, num, date } from '../../../lib/format';
import { invoiceTotal, sum } from '../../../lib/calc';

const STATUS_COLOR = { Pending: 'mango', Dispatched: 'sky', Delivered: 'mint' };

export default function SaleList() {
  const toast = useToast();
  const navigate = useNavigate();
  const { sales: items, stats, addSale, updateSale, deleteSale, generateInvoiceFromSale } = useFactory();
  const { config } = useSettings();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => items.filter((s) => {
    const q = search.toLowerCase();
    const matchSearch =
      (s.orderNo || '').toLowerCase().includes(q) ||
      (s.customer || '').toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || s.status === statusFilter;
    return matchSearch && matchStatus;
  }), [items, search, statusFilter]);

  const openAdd = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (item) => { setEditing(item); setFormOpen(true); };
  const closeForm = () => { setFormOpen(false); setEditing(null); };

  const handleSubmit = (payload) => {
    const isDispatch = payload.status === 'Dispatched' || payload.status === 'Delivered';
    if (editing) {
      updateSale(editing.id, payload);
      toast.success(`Updated ${payload.orderNo}`);
    } else {
      addSale(payload);
      toast.success(
        isDispatch
          ? `Created ${payload.orderNo} — stock & storage updated!`
          : `Created ${payload.orderNo} (Pending)`
      );
    }
    closeForm();
  };

  const quickDispatch = (sale) => {
    updateSale(sale.id, { status: 'Dispatched' });
    toast.success(`${sale.orderNo} dispatched — product stock & packaging deducted!`);
  };

  const quickDeliver = (sale) => {
    updateSale(sale.id, { status: 'Delivered' });
    toast.success(`${sale.orderNo} marked Delivered!`);
  };

  const handleGenerateInvoice = (sale) => {
    const inv = generateInvoiceFromSale(sale.id);
    if (inv) {
      toast.success(`Generated ${inv.invoiceNo} for ${sale.orderNo}`);
      navigate(`/billing/${inv.id}`);
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const orderNo = deleteTarget.orderNo;
    const hadStock = deleteTarget.stockDeducted;
    deleteSale(deleteTarget.id);
    setDeleteTarget(null);
    toast.error(hadStock ? `Deleted ${orderNo} & restored stock` : `Deleted ${orderNo}`);
  };

  const columns = [
    {
      key: 'orderNo', label: 'Order & Customer',
      render: (r) => (
        <div className="min-w-[155px]">
          <p className="font-semibold text-cocoa-900 num">{r.orderNo}</p>
          <p className="text-[11px] text-cocoa-500">{r.customer}</p>
        </div>
      ),
    },
    { key: 'date', label: 'Date', nowrap: true, render: (r) => <span className="num text-xs text-cocoa-600">{date(r.date, config.dateFormat)}</span> },
    {
      key: 'qty', label: 'Volume', nowrap: true,
      render: (r) => (
        <div>
          <span className="num text-xs font-medium text-cocoa-900">{num(sum(r.items, 'qty'))} units</span>
          <p className="text-[10px] text-cocoa-400">
            {(r.items || []).length} line{(r.items || []).length !== 1 ? 's' : ''}
            {r.stockDeducted ? ' · Stock deducted' : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'total', label: 'Total', nowrap: true,
      render: (r) => (
        <span className="num font-semibold text-cocoa-900">
          {currency(invoiceTotal(r.items, r.taxPercent ?? config.taxPercent).total, config.currency)}
        </span>
      ),
    },
    {
      key: 'invoice', label: 'Invoice', nowrap: true,
      render: (r) =>
        r.invoiceId ? (
          <Link to={`/billing/${r.invoiceId}`} className="inline-flex items-center gap-1 text-xs font-medium num text-berry-600 hover:underline">
            <FileText size={12} /> {r.invoiceNo || 'View'}
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => handleGenerateInvoice(r)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-berry-50 text-berry-600 border border-berry-500/20 hover:bg-berry-100 transition-colors cursor-pointer"
          >
            + Invoice
          </button>
        ),
    },
    { key: 'status', label: 'Status', nowrap: true, render: (r) => <Pill color={STATUS_COLOR[r.status] || 'neutral'}>{r.status}</Pill> },
    {
      key: 'actions', label: '', align: 'right', nowrap: true,
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          {r.status === 'Pending' && (
            <button
              type="button"
              onClick={() => quickDispatch(r)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-sky-600 bg-sky-50 hover:bg-sky-100 transition-colors cursor-pointer"
            >
              <Truck size={12} /> Dispatch
            </button>
          )}
          {r.status === 'Dispatched' && (
            <button
              type="button"
              onClick={() => quickDeliver(r)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-mint-600 bg-mint-50 hover:bg-mint-100 transition-colors cursor-pointer"
            >
              <CheckCircle2 size={12} /> Deliver
            </button>
          )}
          <button
            type="button"
            onClick={() => openEdit(r)}
            className="p-1.5 rounded-md text-cocoa-600 hover:bg-cream-200 transition-colors cursor-pointer"
            aria-label={`Edit ${r.orderNo}`}
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            className="p-1.5 rounded-md text-chili-500 hover:bg-chili-100 transition-colors cursor-pointer"
            aria-label={`Delete ${r.orderNo}`}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  const renderMobileCard = (r) => (
    <div className="glass-surface rounded-xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold num text-cocoa-900">{r.orderNo}</p>
          <p className="text-xs text-cocoa-600">{r.customer}</p>
        </div>
        <Pill color={STATUS_COLOR[r.status] || 'neutral'}>{r.status}</Pill>
      </div>
      <div className="flex items-center justify-between text-xs bg-cream-50 rounded-lg p-2.5 border border-cream-200/70">
        <span className="num text-cocoa-600">{num(sum(r.items, 'qty'))} units · {date(r.date, config.dateFormat)}</span>
        <span className="num font-bold text-cocoa-900">
          {currency(invoiceTotal(r.items, r.taxPercent ?? config.taxPercent).total, config.currency)}
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {r.invoiceId ? (
          <Link to={`/billing/${r.invoiceId}`} className="text-xs font-medium text-berry-600 num hover:underline">
            {r.invoiceNo}
          </Link>
        ) : (
          <button type="button" onClick={() => handleGenerateInvoice(r)} className="text-xs font-medium text-berry-600 hover:underline">
            + Create Invoice
          </button>
        )}
        <div className="flex items-center gap-1.5">
          {r.status === 'Pending' && <Button size="sm" variant="outline" onClick={() => quickDispatch(r)}>Dispatch</Button>}
          {r.status === 'Dispatched' && <Button size="sm" variant="mint" onClick={() => quickDeliver(r)}>Deliver</Button>}
          <Button size="sm" variant="secondary" onClick={() => openEdit(r)}>Edit</Button>
          <Button size="sm" variant="ghost" className="text-chili-500" aria-label={`Delete ${r.orderNo}`} onClick={() => setDeleteTarget(r)}>
            <Trash2 size={13} />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <PageHeader
        title="Sales Orders"
        subtitle={`${items.length} orders · GST default ${config.taxPercent}% from Settings · auto-deducts stock on dispatch`}
        actions={<Button onClick={openAdd}><Plus size={15} /> New Order</Button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Total Sales Value" value={currency(stats.totalSalesRevenue, config.currency)} sub={`${items.length} orders`} icon={TrendingUp} tone="berry" />
        <StatCard label="Pending Orders" value={num(stats.pendingOrdersCount)} sub={`${stats.dispatchedOrdersCount} dispatched`} icon={Clock} tone="mango" valueTone="mango" delay={0.05} />
        <StatCard label="Pending Value" value={currency(stats.pendingOrdersValue, config.currency)} sub="Awaiting dispatch" icon={Truck} tone="sky" valueTone="sky" delay={0.1} />
      </div>

      <div className="glass-surface rounded-xl p-3.5 mb-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <Input placeholder="Search by order no or customer..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Dropdown
          options={[
            { value: 'all', label: 'All statuses' },
            { value: 'Pending', label: 'Pending' },
            { value: 'Dispatched', label: 'Dispatched' },
            { value: 'Delivered', label: 'Delivered' },
          ]}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </div>

      <Table
        columns={columns}
        data={filtered}
        renderMobileCard={renderMobileCard}
        emptyText="No orders match your filters."
      />

      <Modal open={formOpen} onClose={closeForm} title={editing ? `Edit Order ${editing.orderNo}` : 'New Sale Order'} size="xl">
        <SaleForm key={editing?.id || 'new'} initial={editing} onSubmit={handleSubmit} onCancel={closeForm} />
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        tone={deleteTarget?.stockDeducted ? 'warning' : 'danger'}
        title="Delete sales order?"
        subject={deleteTarget ? `${deleteTarget.orderNo} · ${deleteTarget.customer}` : ''}
        description="This order will be permanently removed from your sales history."
        impacts={
          deleteTarget?.stockDeducted
            ? [
                `Restore ${num(sum(deleteTarget.items, 'qty'))} units back to product stock`,
                ...(deleteTarget.boxUsedQty > 0 && deleteTarget.boxUsedName ? [`Restore ${num(deleteTarget.boxUsedQty)} ${deleteTarget.boxUsedName}`] : []),
                ...(deleteTarget.storageLocation ? [`Re-allocate capacity in ${deleteTarget.storageLocation}`] : []),
              ]
            : []
        }
        confirmLabel={deleteTarget?.stockDeducted ? 'Delete & restore stock' : 'Delete order'}
      />
    </>
  );
}
