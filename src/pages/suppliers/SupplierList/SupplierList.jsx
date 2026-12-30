import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Truck, MapPin, Phone, Mail, Plus, Pencil, Trash2, Package, ArrowRight } from 'lucide-react';
import PageHeader from '../../../components/layout/PageHeader';
import Button from '../../../components/ui/Button';
import Pill from '../../../components/ui/Pill';
import Input from '../../../components/ui/Input';
import Dropdown from '../../../components/ui/Dropdown';
import Modal from '../../../components/ui/Modal';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import EmptyState from '../../../components/ui/EmptyState';
import StatCard from '../../../components/ui/StatCard';
import SupplierForm from '../SupplierForm/SupplierForm';
import { useFactory } from '../../../contexts/FactoryContext';
import { useSettings } from '../../../contexts/SettingsContext';
import { currency, num } from '../../../lib/format';
import { stockStatus, stockValue } from '../../../lib/calc';
import { useToast } from '../../../components/ui/Toast';

export default function SupplierList() {
  const toast = useToast();
  const { suppliers: items, rawMaterials, addSupplier, updateSupplier, deleteSupplier } = useFactory();
  const { config } = useSettings();

  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const cities = useMemo(
    () => ['all', ...new Set(items.map((s) => s.city).filter(Boolean))],
    [items]
  );

  // Map each supplier name to live raw materials & total stock value
  const linkedStats = useMemo(() => {
    const map = {};
    rawMaterials.forEach((m) => {
      if (!m.supplier) return;
      if (!map[m.supplier]) map[m.supplier] = { items: [], value: 0, lowCount: 0 };
      map[m.supplier].items.push(m);
      map[m.supplier].value += stockValue(m.stock, m.unitCost);
      if (stockStatus(m.stock, m.reorder) !== 'ok') map[m.supplier].lowCount += 1;
    });
    return map;
  }, [rawMaterials]);

  const filtered = useMemo(() => items.filter((s) => {
    const q = search.toLowerCase();
    const matchSearch =
      s.name.toLowerCase().includes(q) ||
      (s.contact || '').toLowerCase().includes(q) ||
      (s.materials || []).some((m) => m.toLowerCase().includes(q));
    const matchCity = cityFilter === 'all' || s.city === cityFilter;
    return matchSearch && matchCity;
  }), [items, search, cityFilter]);

  const totalSuppliedValue = Object.values(linkedStats).reduce((s, v) => s + v.value, 0);

  const openAdd = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (s) => { setEditing(s); setFormOpen(true); };
  const closeForm = () => { setFormOpen(false); setEditing(null); };

  const handleSubmit = (payload) => {
    if (editing) {
      updateSupplier(editing.id, payload);
      toast.success(`Updated "${payload.name}"`);
    } else {
      addSupplier(payload);
      toast.success(`Added "${payload.name}"`);
    }
    closeForm();
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const name = deleteTarget.name;
    deleteSupplier(deleteTarget.id);
    setDeleteTarget(null);
    toast.error(`Deleted "${name}"`);
  };

  return (
    <>
      <PageHeader
        title="Suppliers"
        subtitle={`${items.length} vendors across ${Math.max(cities.length - 1, 0)} cities · linked live to raw materials`}
        actions={<Button onClick={openAdd}><Plus size={15} /> Add Supplier</Button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="Active Vendors" value={num(items.length)} sub={`${Math.max(cities.length - 1, 0)} cities`} icon={Truck} tone="mint" />
        <StatCard label="Linked Ingredients" value={num(rawMaterials.length)} sub="Assigned in inventory" icon={Package} tone="berry" to="/raw-materials" delay={0.05} />
        <StatCard label="Supplied Stock Value" value={currency(totalSuppliedValue, config.currency)} sub="Current inventory held" icon={Truck} tone="sky" delay={0.1} />
      </div>

      <div className="glass-surface rounded-xl p-3.5 mb-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <Input
            placeholder="Search by name, contact, or material..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Dropdown
          options={cities.map((c) => ({ value: c, label: c === 'all' ? 'All cities' : c }))}
          value={cityFilter}
          onChange={setCityFilter}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Truck size={24} />}
          title="No suppliers found"
          message="Try a different search, or add your first supplier."
          action={<Button onClick={openAdd}><Plus size={15} /> Add Supplier</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((s) => {
            const link = linkedStats[s.name] || { items: [], value: 0, lowCount: 0 };
            return (
              <div
                key={s.id}
                className="glass-surface glass-hover rounded-xl p-5 flex flex-col"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-semibold text-cocoa-900 truncate">{s.name}</h3>
                    <p className="text-xs text-cocoa-400 mt-0.5 flex items-center gap-1">
                      <MapPin size={11} /> {s.city || 'No city listed'}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-berry-100 to-plum-100 text-berry-600 flex items-center justify-center text-sm font-bold shrink-0">
                    {s.name.slice(0, 2).toUpperCase()}
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 text-sm">
                  <p className="text-cocoa-700 font-medium">{s.contact}</p>
                  <p className="text-cocoa-600 num text-xs flex items-center gap-1.5">
                    <Phone size={12} className="text-cocoa-400" /> {s.phone}
                  </p>
                  {s.email && (
                    <p className="text-cocoa-600 truncate text-xs flex items-center gap-1.5">
                      <Mail size={12} className="text-cocoa-400 shrink-0" /> {s.email}
                    </p>
                  )}
                </div>

                {/* Live linked inventory summary */}
                <div className="mt-4 p-3 rounded-lg bg-cream-50 border border-cream-200/80 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-cocoa-400">Stock Supplied</p>
                    <p className="num font-semibold text-cocoa-900 mt-0.5">
                      {currency(link.value, config.currency)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider text-cocoa-400">Ingredients</p>
                    <p className="font-semibold text-cocoa-900 mt-0.5">
                      {link.items.length} item{link.items.length !== 1 ? 's' : ''}
                      {link.lowCount > 0 && (
                        <span className="text-chili-600 ml-1">({link.lowCount} low)</span>
                      )}
                    </p>
                  </div>
                </div>

                {s.materials && s.materials.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {s.materials.map((m) => (
                      <Pill key={m} color="berry">{m}</Pill>
                    ))}
                  </div>
                )}

                <div className="mt-auto pt-4 flex items-center justify-between border-t border-cream-200/80 mt-4">
                  <Link
                    to="/raw-materials"
                    className="inline-flex items-center gap-1 text-xs font-medium text-berry-500 hover:underline"
                  >
                    View stock <ArrowRight size={11} />
                  </Link>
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

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? 'Edit Supplier' : 'Add Supplier'}
        size="lg"
      >
        <SupplierForm key={editing?.id || 'new'} initial={editing} onSubmit={handleSubmit} onCancel={closeForm} />
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        tone="danger"
        title="Delete supplier?"
        subject={deleteTarget?.name}
        description="This vendor will be removed from your directory and supplier dropdowns."
        warningNote={
          deleteTarget && (linkedStats[deleteTarget.name]?.items?.length || 0) > 0
            ? `${linkedStats[deleteTarget.name].items.length} raw material(s) still reference this supplier name.`
            : undefined
        }
        confirmLabel="Delete supplier"
      />
    </>
  );
}
