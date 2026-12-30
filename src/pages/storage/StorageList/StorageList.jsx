import { useMemo, useState } from 'react';
import { Snowflake, Thermometer, MapPin, Plus, Pencil, Trash2, AlertTriangle, Warehouse } from 'lucide-react';
import PageHeader from '../../../components/layout/PageHeader';
import Button from '../../../components/ui/Button';
import Pill from '../../../components/ui/Pill';
import Input from '../../../components/ui/Input';
import Dropdown from '../../../components/ui/Dropdown';
import Modal from '../../../components/ui/Modal';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import StatCard from '../../../components/ui/StatCard';
import EmptyState from '../../../components/ui/EmptyState';
import { useToast } from '../../../components/ui/Toast';
import StorageForm from '../StorageForm/StorageForm';
import { useFactory } from '../../../contexts/FactoryContext';
import { num } from '../../../lib/format';

function CapacityBar({ used, capacity }) {
  const pct = capacity > 0 ? Math.round((used / capacity) * 100) : 0;
  const widthPct = Math.min(pct, 100);
  const color = pct >= 90 ? 'bg-chili-500' : pct >= 70 ? 'bg-mango-500' : 'bg-mint-500';
  const free = Math.max(capacity - used, 0);
  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-[11px] mb-1">
        <span className="text-cocoa-600 font-medium num">{num(used)} / {num(capacity)} units</span>
        <span className={`font-semibold num ${pct >= 90 ? 'text-chili-600' : pct >= 70 ? 'text-mango-600' : 'text-mint-600'}`}>
          {pct}%
        </span>
      </div>
      <div className="h-2 rounded-full bg-cream-200 overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all duration-300`} style={{ width: `${widthPct}%` }} />
      </div>
      <p className="text-[10px] text-cocoa-400 mt-1 num">
        {pct > 100 ? `Over capacity by ${num(used - capacity)} units!` : `${num(free)} units free`}
      </p>
    </div>
  );
}

export default function StorageList() {
  const toast = useToast();
  const { storage: items, rawMaterials, production, stats, addStorage, updateStorage, deleteStorage } = useFactory();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const types = useMemo(() => ['all', ...new Set(items.map((i) => i.type))], [items]);

  const linkedByLocation = useMemo(() => {
    const map = {};
    rawMaterials.forEach((m) => {
      if (!m.location) return;
      if (!map[m.location]) map[m.location] = { materials: [], batches: 0 };
      map[m.location].materials.push(m.name);
    });
    production.forEach((b) => {
      if (!b.storageLocation) return;
      if (!map[b.storageLocation]) map[b.storageLocation] = { materials: [], batches: 0 };
      map[b.storageLocation].batches += 1;
    });
    return map;
  }, [rawMaterials, production]);

  const filtered = useMemo(() => items.filter((i) => {
    const q = search.toLowerCase();
    const matchSearch = i.name.toLowerCase().includes(q) || (i.location || '').toLowerCase().includes(q);
    const matchType = typeFilter === 'all' || i.type === typeFilter;
    return matchSearch && matchType;
  }), [items, search, typeFilter]);

  const openAdd = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (item) => { setEditing(item); setFormOpen(true); };
  const closeForm = () => { setFormOpen(false); setEditing(null); };

  const handleSubmit = (payload) => {
    if (editing) {
      updateStorage(editing.id, payload);
      toast.success(`Updated "${payload.name}"`);
    } else {
      addStorage(payload);
      toast.success(`Added "${payload.name}"`);
    }
    closeForm();
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const name = deleteTarget.name;
    deleteStorage(deleteTarget.id);
    setDeleteTarget(null);
    toast.error(`Deleted "${name}"`);
  };

  return (
    <>
      <PageHeader
        title="Storage & Cold Rooms"
        subtitle={`${items.length} locations · ${stats.storageUtilization}% utilized · auto-updated by production & sales`}
        actions={<Button onClick={openAdd}><Plus size={15} /> Add Location</Button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Total Capacity" value={num(stats.totalStorageCapacity)} sub={`${items.length} locations`} icon={Warehouse} tone="sky" />
        <StatCard label="Currently Used" value={num(stats.totalStorageUsed)} sub={`${stats.storageUtilization}% utilization`} icon={Snowflake} tone="berry" valueTone="berry" delay={0.05} />
        <StatCard label="Near Full (≥90%)" value={num(stats.nearFullLocations)} sub="Need attention" icon={AlertTriangle} tone={stats.nearFullLocations > 0 ? 'chili' : 'mint'} valueTone={stats.nearFullLocations > 0 ? 'chili' : 'mint'} delay={0.1} />
      </div>

      <div className="glass-surface rounded-xl p-3.5 mb-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <Input placeholder="Search by name or physical location..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Dropdown
          options={types.map((t) => ({ value: t, label: t === 'all' ? 'All types' : t }))}
          value={typeFilter}
          onChange={setTypeFilter}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Snowflake size={24} />}
          title="No storage locations found"
          message="Try a different search or add a cold room / warehouse."
          action={<Button onClick={openAdd}><Plus size={15} /> Add Location</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((s) => {
            const pct = s.capacity > 0 ? Math.round((s.used / s.capacity) * 100) : 0;
            const statusColor = pct >= 90 ? 'chili' : pct >= 70 ? 'mango' : 'mint';
            const statusLabel = pct > 100 ? 'Over Capacity' : pct >= 90 ? 'Near Full' : pct >= 70 ? 'Getting Full' : 'Healthy';
            const linked = linkedByLocation[s.name] || { materials: [], batches: 0 };
            return (
              <div
                key={s.id}
                className="glass-surface glass-hover rounded-xl p-5 flex flex-col"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-semibold text-cocoa-900 truncate">{s.name}</h3>
                    <p className="text-xs text-cocoa-400 mt-0.5 flex items-center gap-1 truncate">
                      <MapPin size={11} className="shrink-0" /> {s.location || '—'}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                    <Snowflake size={18} />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <Pill color="sky">{s.type}</Pill>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cream-100 text-cocoa-700 num font-medium">
                    <Thermometer size={11} className="text-sky-500" /> {s.temp}°C
                  </span>
                </div>

                <div className="mt-4">
                  <CapacityBar used={s.used} capacity={s.capacity} />
                </div>

                {(linked.materials.length > 0 || linked.batches > 0) && (
                  <div className="mt-3 p-2.5 rounded-lg bg-cream-50 border border-cream-200/70 space-y-1.5">
                    {linked.materials.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {linked.materials.slice(0, 3).map((m) => (
                          <span key={m} className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-cream-200 text-cocoa-600">
                            {m}
                          </span>
                        ))}
                        {linked.materials.length > 3 && (
                          <span className="text-[10px] text-cocoa-400">+{linked.materials.length - 3}</span>
                        )}
                      </div>
                    )}
                    {linked.batches > 0 && (
                      <p className="text-[10px] text-cocoa-400">
                        {linked.batches} linked production batch{linked.batches !== 1 ? 'es' : ''}
                      </p>
                    )}
                  </div>
                )}

                {s.notes && (
                  <p className="text-xs text-cocoa-400 mt-3 italic">"{s.notes}"</p>
                )}

                <div className="mt-auto pt-4 flex justify-between items-center border-t border-cream-200/80 mt-4">
                  <Pill color={statusColor}>{statusLabel}</Pill>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(s)}
                      className="p-1.5 rounded-md text-cocoa-600 hover:bg-cream-200 transition-colors cursor-pointer"
                      aria-label={`Edit ${s.name}`}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(s)}
                      className="p-1.5 rounded-md text-chili-500 hover:bg-chili-100 transition-colors cursor-pointer"
                      aria-label={`Delete ${s.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={formOpen} onClose={closeForm} title={editing ? 'Edit Storage' : 'Add Storage'} size="lg">
        <StorageForm key={editing?.id || 'new'} initial={editing} onSubmit={handleSubmit} onCancel={closeForm} />
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        tone="danger"
        title="Delete storage location?"
        subject={deleteTarget ? `${deleteTarget.name} · ${num(deleteTarget.used)} / ${num(deleteTarget.capacity)} used` : ''}
        description="Removing this room updates total warehouse capacity and utilization across Dashboard & Reports."
        warningNote={
          deleteTarget && ((linkedByLocation[deleteTarget.name]?.materials?.length || 0) > 0 || (linkedByLocation[deleteTarget.name]?.batches || 0) > 0)
            ? `Linked to ${linkedByLocation[deleteTarget.name].materials.length} material(s) and ${linkedByLocation[deleteTarget.name].batches} batch(es).`
            : undefined
        }
        confirmLabel="Delete location"
      />
    </>
  );
}
