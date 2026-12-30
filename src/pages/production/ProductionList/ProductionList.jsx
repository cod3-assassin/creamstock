import { useMemo, useState } from 'react';
import { Factory, Package, AlertTriangle, Gauge, Plus, Pencil, Trash2, CheckCircle2, Snowflake } from 'lucide-react';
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
import ProductionForm from '../ProductionForm/ProductionForm';
import { useFactory } from '../../../contexts/FactoryContext';
import { useSettings } from '../../../contexts/SettingsContext';
import { num, date } from '../../../lib/format';
import { yieldPercent } from '../../../lib/calc';

function YieldBar({ inputKg, outputUnits }) {
  const pct = yieldPercent(outputUnits, inputKg);
  const barWidth = Math.min(pct, 100);
  const color = pct >= 90 ? 'bg-mint-500' : pct >= 70 ? 'bg-mango-500' : 'bg-chili-500';
  return (
    <div className="min-w-[100px]">
      <div className="h-1.5 rounded-full bg-cream-200 overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${barWidth}%` }} />
      </div>
      <p className="text-[10px] text-cocoa-400 mt-1 num">{pct}% yield</p>
    </div>
  );
}

const STATUS_COLOR = { Draft: 'neutral', 'In Progress': 'mango', Completed: 'mint' };

export default function ProductionList() {
  const toast = useToast();
  const { production: items, stats, addBatch, updateBatch, deleteBatch } = useFactory();
  const { config } = useSettings();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => items.filter((i) => {
    const q = search.toLowerCase();
    const matchSearch =
      (i.batchNo || '').toLowerCase().includes(q) ||
      (i.product || '').toLowerCase().includes(q) ||
      (i.storageLocation || '').toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || i.status === statusFilter;
    return matchSearch && matchStatus;
  }), [items, search, statusFilter]);

  const openAdd = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (item) => { setEditing(item); setFormOpen(true); };
  const closeForm = () => { setFormOpen(false); setEditing(null); };

  const handleSubmit = (payload) => {
    if (editing) {
      updateBatch(editing.id, payload);
      toast.success(
        payload.status === 'Completed' && !editing.stockApplied
          ? `${payload.batchNo} completed — product, raw material & storage synced!`
          : `Updated ${payload.batchNo}`
      );
    } else {
      addBatch(payload);
      toast.success(
        payload.status === 'Completed'
          ? `${payload.batchNo} completed — inventory & storage updated!`
          : `Logged batch ${payload.batchNo}`
      );
    }
    closeForm();
  };

  const quickComplete = (batch) => {
    if (Number(batch.outputUnits) <= 0) {
      openEdit({ ...batch, status: 'Completed' });
      toast.info('Enter output units to complete this batch');
      return;
    }
    updateBatch(batch.id, { status: 'Completed' });
    toast.success(`${batch.batchNo} completed — +${num(batch.outputUnits)} ${batch.product} added to stock!`);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const batchNo = deleteTarget.batchNo;
    const hadImpact = deleteTarget.stockApplied;
    deleteBatch(deleteTarget.id);
    setDeleteTarget(null);
    toast.error(hadImpact ? `Deleted ${batchNo} & reverted stock` : `Deleted ${batchNo}`);
  };

  const columns = [
    {
      key: 'batchNo', label: 'Batch & Product',
      render: (r) => (
        <div className="min-w-[155px]">
          <p className="font-semibold text-cocoa-900 num">{r.batchNo}</p>
          <p className="text-[11px] text-cocoa-600">{r.product}</p>
          {r.storageLocation && (
            <p className="text-[10px] text-cocoa-400 flex items-center gap-1 mt-0.5">
              <Snowflake size={10} className="text-sky-500" /> {r.storageLocation}
            </p>
          )}
        </div>
      ),
    },
    { key: 'date', label: 'Date', nowrap: true, render: (r) => <span className="num text-xs text-cocoa-600">{date(r.date, config.dateFormat)}</span> },
    { key: 'inputKg', label: 'Input Mix', nowrap: true, render: (r) => <span className="num text-xs">{num(r.inputKg)} kg</span> },
    {
      key: 'outputUnits', label: 'Output', nowrap: true,
      render: (r) => (
        <div>
          <span className="num font-medium text-cocoa-900">{num(r.outputUnits)} units</span>
          {r.stockApplied && (
            <p className="text-[10px] text-mint-600">Synced to stock</p>
          )}
        </div>
      ),
    },
    {
      key: 'wastage', label: 'Wastage', nowrap: true,
      render: (r) => (
        <span className={`num text-xs ${r.wastage > 10 ? 'text-chili-600 font-semibold' : 'text-cocoa-600'}`}>
          {num(r.wastage)}
        </span>
      ),
    },
    {
      key: 'yield', label: 'Yield',
      render: (r) => r.outputUnits > 0 ? <YieldBar inputKg={r.inputKg} outputUnits={r.outputUnits} /> : <span className="text-xs text-cocoa-300">—</span>,
    },
    { key: 'status', label: 'Status', nowrap: true, render: (r) => <Pill color={STATUS_COLOR[r.status] || 'neutral'}>{r.status}</Pill> },
    {
      key: 'actions', label: '', align: 'right', nowrap: true,
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          {r.status !== 'Completed' && (
            <button
              type="button"
              onClick={() => quickComplete(r)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-mint-600 bg-mint-50 hover:bg-mint-100 transition-colors cursor-pointer"
            >
              <CheckCircle2 size={12} /> Complete
            </button>
          )}
          <button
            type="button"
            onClick={() => openEdit(r)}
            className="p-1.5 rounded-md text-cocoa-600 hover:bg-cream-200 transition-colors cursor-pointer"
            aria-label={`Edit ${r.batchNo}`}
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            className="p-1.5 rounded-md text-chili-500 hover:bg-chili-100 transition-colors cursor-pointer"
            aria-label={`Delete ${r.batchNo}`}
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
          <p className="font-semibold num text-cocoa-900">{r.batchNo}</p>
          <p className="text-xs text-cocoa-600">{r.product}</p>
        </div>
        <Pill color={STATUS_COLOR[r.status] || 'neutral'}>{r.status}</Pill>
      </div>
      <div className="grid grid-cols-3 gap-2 text-xs bg-cream-50 rounded-lg p-2.5 border border-cream-200/70">
        <div>
          <p className="text-[10px] uppercase text-cocoa-400">Input</p>
          <p className="num font-semibold">{num(r.inputKg)} kg</p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-cocoa-400">Output</p>
          <p className="num font-semibold">{num(r.outputUnits)}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-cocoa-400">Wastage</p>
          <p className={`num font-semibold ${r.wastage > 10 ? 'text-chili-600' : ''}`}>{num(r.wastage)}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-cocoa-400">{r.storageLocation || date(r.date, config.dateFormat)}</span>
        <div className="flex items-center gap-1.5">
          {r.status !== 'Completed' && (
            <Button size="sm" variant="mint" onClick={() => quickComplete(r)}>Complete</Button>
          )}
          <Button size="sm" variant="secondary" onClick={() => openEdit(r)}>Edit</Button>
          <Button size="sm" variant="ghost" className="text-chili-500" aria-label={`Delete ${r.batchNo}`} onClick={() => setDeleteTarget(r)}>
            <Trash2 size={13} />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <PageHeader
        title="Production"
        subtitle={`${items.length} batches · ${stats.completedBatchesCount} completed · auto-syncs stock & storage`}
        actions={<Button onClick={openAdd}><Plus size={15} /> Log Batch</Button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        <StatCard label="Total Output" value={`${num(stats.totalProducedUnits)}`} sub="units produced" icon={Package} tone="berry" />
        <StatCard label="Active Runs" value={num(stats.activeBatches)} sub="In progress" icon={Factory} tone="mango" valueTone="mango" delay={0.05} />
        <StatCard label="Total Wastage" value={num(stats.totalWastage)} sub="rejected units" icon={AlertTriangle} tone="chili" valueTone="chili" delay={0.1} />
        <StatCard label="Avg Yield" value={`${stats.avgYield}%`} sub="mix-to-unit efficiency" icon={Gauge} tone="mint" valueTone="mint" delay={0.15} />
      </div>

      <div className="glass-surface rounded-xl p-3.5 mb-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <Input placeholder="Search by batch no, product, or room..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Dropdown
          options={[
            { value: 'all', label: 'All statuses' },
            { value: 'Draft', label: 'Draft' },
            { value: 'In Progress', label: 'In Progress' },
            { value: 'Completed', label: 'Completed' },
          ]}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </div>

      <Table
        columns={columns}
        data={filtered}
        renderMobileCard={renderMobileCard}
        emptyText="No batches match your filters."
      />

      <Modal open={formOpen} onClose={closeForm} title={editing ? `Edit Batch ${editing.batchNo}` : 'Log Production Batch'} size="xl">
        <ProductionForm key={editing?.id || 'new'} initial={editing} onSubmit={handleSubmit} onCancel={closeForm} />
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        tone={deleteTarget?.stockApplied ? 'warning' : 'danger'}
        title="Delete production batch?"
        subject={deleteTarget ? `${deleteTarget.batchNo} · ${deleteTarget.product}` : ''}
        description="This action permanently removes the batch record from production history."
        impacts={
          deleteTarget?.stockApplied
            ? [
                `Subtract ${num(deleteTarget.outputUnits)} units from ${deleteTarget.product} stock`,
                ...(deleteTarget.rawMaterialsUsed?.length ? [`Restore ${deleteTarget.rawMaterialsUsed.length} consumed raw material(s)`] : []),
                ...(deleteTarget.packagingQty > 0 && deleteTarget.packagingName ? [`Restore ${num(deleteTarget.packagingQty)} ${deleteTarget.packagingName}`] : []),
                ...(deleteTarget.storageLocation ? [`Free ${num(deleteTarget.outputUnits)} units in ${deleteTarget.storageLocation}`] : []),
              ]
            : []
        }
        confirmLabel={deleteTarget?.stockApplied ? 'Delete & revert stock' : 'Delete batch'}
      />
    </>
  );
}
