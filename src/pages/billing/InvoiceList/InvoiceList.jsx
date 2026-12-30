import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Receipt, CheckCircle2, AlertCircle, Plus, Pencil, Trash2, Eye, Link2 } from 'lucide-react';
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
import InvoiceForm from '../InvoiceForm/InvoiceForm';
import { useFactory } from '../../../contexts/FactoryContext';
import { useSettings } from '../../../contexts/SettingsContext';
import { currency, num, date } from '../../../lib/format';
import { invoiceTotal, sum } from '../../../lib/calc';

const STATUS_COLOR = { Paid: 'mint', Pending: 'mango', Overdue: 'chili' };

export default function InvoiceList() {
  const toast = useToast();
  const { invoices: items, stats, addInvoice, updateInvoice, markInvoicePaid, deleteInvoice } = useFactory();
  const { config } = useSettings();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => items.filter((i) => {
    const q = search.toLowerCase();
    const matchSearch =
      (i.invoiceNo || '').toLowerCase().includes(q) ||
      (i.customer || '').toLowerCase().includes(q) ||
      (i.orderNo || '').toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || i.status === statusFilter;
    return matchSearch && matchStatus;
  }), [items, search, statusFilter]);

  const openAdd = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (item) => { setEditing(item); setFormOpen(true); };
  const closeForm = () => { setFormOpen(false); setEditing(null); };

  const handleSubmit = (payload) => {
    if (editing) {
      updateInvoice(editing.id, payload);
      toast.success(`Updated ${payload.invoiceNo}`);
    } else {
      addInvoice(payload);
      toast.success(`Created ${payload.invoiceNo}`);
    }
    closeForm();
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const no = deleteTarget.invoiceNo;
    deleteInvoice(deleteTarget.id);
    setDeleteTarget(null);
    toast.error(`Deleted ${no}`);
  };

  const handleMarkPaid = (inv) => {
    markInvoicePaid(inv.id);
    toast.success(`${inv.invoiceNo} marked as Paid`);
  };

  const columns = [
    {
      key: 'invoiceNo', label: 'Invoice',
      render: (r) => (
        <Link to={`/billing/${r.id}`} className="block group min-w-[155px]">
          <p className="font-semibold text-cocoa-900 num group-hover:text-berry-600 transition-colors">{r.invoiceNo}</p>
          <p className="text-[11px] text-cocoa-500">{r.customer}</p>
          {r.orderNo && (
            <p className="text-[10px] text-sky-600 num inline-flex items-center gap-0.5 mt-0.5">
              <Link2 size={10} /> {r.orderNo}
            </p>
          )}
        </Link>
      ),
    },
    { key: 'date', label: 'Issued', nowrap: true, render: (r) => <span className="num text-xs text-cocoa-600">{date(r.date, config.dateFormat)}</span> },
    { key: 'dueDate', label: 'Due', nowrap: true, render: (r) => <span className="num text-xs text-cocoa-600">{date(r.dueDate, config.dateFormat)}</span> },
    { key: 'items', label: 'Units', nowrap: true, render: (r) => <span className="num text-xs">{num(sum(r.items, 'qty'))}</span> },
    {
      key: 'total', label: 'Total', nowrap: true,
      render: (r) => <span className="num font-semibold text-cocoa-900">{currency(invoiceTotal(r.items, r.taxPercent).total, config.currency)}</span>,
    },
    { key: 'status', label: 'Status', nowrap: true, render: (r) => <Pill color={STATUS_COLOR[r.status] || 'neutral'}>{r.status}</Pill> },
    {
      key: 'actions', label: '', align: 'right', nowrap: true,
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          {r.status !== 'Paid' && (
            <button
              type="button"
              onClick={() => handleMarkPaid(r)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-mint-600 bg-mint-50 hover:bg-mint-100 transition-colors cursor-pointer"
            >
              <CheckCircle2 size={12} /> Paid
            </button>
          )}
          <Link
            to={`/billing/${r.id}`}
            className="p-1.5 rounded-md text-cocoa-600 hover:bg-cream-200 transition-colors"
            aria-label={`View ${r.invoiceNo}`}
          >
            <Eye size={14} />
          </Link>
          <button
            type="button"
            onClick={() => openEdit(r)}
            className="p-1.5 rounded-md text-cocoa-600 hover:bg-cream-200 transition-colors cursor-pointer"
            aria-label={`Edit ${r.invoiceNo}`}
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            className="p-1.5 rounded-md text-chili-500 hover:bg-chili-100 transition-colors cursor-pointer"
            aria-label={`Delete ${r.invoiceNo}`}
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
        <Link to={`/billing/${r.id}`} className="min-w-0">
          <p className="font-semibold num text-cocoa-900">{r.invoiceNo}</p>
          <p className="text-xs text-cocoa-600 truncate">{r.customer}</p>
        </Link>
        <Pill color={STATUS_COLOR[r.status] || 'neutral'}>{r.status}</Pill>
      </div>
      <div className="flex items-center justify-between text-xs bg-cream-50 rounded-lg p-2.5 border border-cream-200/70">
        <span className="num text-cocoa-600">Due {date(r.dueDate, config.dateFormat)}</span>
        <span className="num font-bold text-cocoa-900">{currency(invoiceTotal(r.items, r.taxPercent).total, config.currency)}</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        {r.orderNo ? <span className="text-[11px] num text-sky-600">{r.orderNo}</span> : <span />}
        <div className="flex items-center gap-1.5">
          {r.status !== 'Paid' && <Button size="sm" variant="mint" onClick={() => handleMarkPaid(r)}>Paid</Button>}
          <Link to={`/billing/${r.id}`}><Button size="sm" variant="secondary">View</Button></Link>
          <Button size="sm" variant="ghost" className="text-chili-500" aria-label={`Delete ${r.invoiceNo}`} onClick={() => setDeleteTarget(r)}>
            <Trash2 size={13} />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <PageHeader
        title="Billing & Invoices"
        subtitle={`${items.length} invoices · live-synced with sales orders, dashboard & reports`}
        actions={<Button onClick={openAdd}><Plus size={15} /> New Invoice</Button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Total Invoiced" value={currency(stats.totalInvoiced, config.currency)} sub={`${items.length} invoices`} icon={Receipt} tone="plum" />
        <StatCard label="Paid Revenue" value={currency(stats.paidRevenue, config.currency)} sub="Collected" icon={CheckCircle2} tone="mint" valueTone="mint" delay={0.05} />
        <StatCard label="Outstanding" value={currency(stats.outstandingRevenue, config.currency)} sub={`${stats.pendingInvoicesCount} unpaid`} icon={AlertCircle} tone="chili" valueTone="chili" delay={0.1} />
      </div>

      <div className="glass-surface rounded-xl p-3.5 mb-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <Input placeholder="Search by invoice no, order no, or customer..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Dropdown
          options={[
            { value: 'all', label: 'All statuses' },
            { value: 'Paid', label: 'Paid' },
            { value: 'Pending', label: 'Pending' },
            { value: 'Overdue', label: 'Overdue' },
          ]}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </div>

      <Table
        columns={columns}
        data={filtered}
        renderMobileCard={renderMobileCard}
        emptyText="No invoices match your filters."
      />

      <Modal open={formOpen} onClose={closeForm} title={editing ? `Edit ${editing.invoiceNo}` : 'New Invoice'} size="xl">
        <InvoiceForm key={editing?.id || 'new'} initial={editing} onSubmit={handleSubmit} onCancel={closeForm} />
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        tone="danger"
        title="Delete invoice?"
        subject={deleteTarget ? `${deleteTarget.invoiceNo} · ${deleteTarget.customer}` : ''}
        description="This invoice will be removed from Billing, Dashboard revenue, and Reports immediately."
        warningNote={
          deleteTarget?.orderNo
            ? `Linked sales order ${deleteTarget.orderNo} will be unlinked so you can generate a new invoice later.`
            : undefined
        }
        confirmLabel="Delete invoice"
      />
    </>
  );
}
