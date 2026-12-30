import { useState } from 'react';
import { Tag, Boxes, Scale, Truck, Package, AlertTriangle, Receipt, Snowflake } from 'lucide-react';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Dropdown from '../../../components/ui/Dropdown';
import FormIntro from '../../../components/ui/FormIntro';
import { toOptions } from '../../../lib/options';
import { UNITS, RAW_MATERIAL_CATEGORIES } from '../../../data/options';
import { useFactory } from '../../../contexts/FactoryContext';
import { useSettings } from '../../../contexts/SettingsContext';

const EMPTY = {
  name: '', category: 'Dairy', unit: 'kg', stock: 0, reorder: 0,
  unitCost: 0, supplier: '', location: '', expiry: '',
};

export default function RawMaterialForm({ initial = null, onSubmit, onCancel }) {
  const { suppliers, storage } = useFactory();
  const { config } = useSettings();

  const [form, setForm] = useState(() => (initial ? { ...EMPTY, ...initial } : EMPTY));
  const [errors, setErrors] = useState({});

  const supplierOptions = [
    { value: '', label: 'Select supplier', hint: '' },
    ...suppliers.map((s) => ({ value: s.name, label: s.name, hint: s.city || '' })),
  ];

  const storageOptions = [
    { value: '', label: 'Unassigned', hint: 'Assign to a cold room or dry store' },
    ...storage.map((s) => ({ value: s.name, label: s.name, hint: `${s.type} · ${s.temp}°C` })),
  ];

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (Number(form.stock) < 0) e.stock = 'Stock cannot be negative';
    if (Number(form.reorder) < 0) e.reorder = 'Reorder level cannot be negative';
    if (Number(form.unitCost) < 0) e.unitCost = 'Cost cannot be negative';
    if (!form.supplier.trim()) e.supplier = 'Supplier is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      ...form,
      stock: Number(form.stock),
      reorder: Number(form.reorder),
      unitCost: Number(form.unitCost),
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <FormIntro
        icon={Package}
        title={initial ? 'Edit ingredient' : 'Add an ingredient'}
        description="Raw materials connect directly to Suppliers, Storage rooms, and Production batches."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input label="Material name" icon={Tag} placeholder="e.g. Full Cream Milk"
          value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} />
        <Dropdown label="Category" icon={Boxes} options={toOptions(RAW_MATERIAL_CATEGORIES)}
          value={form.category} onChange={(v) => set('category', v)} allowCustom customLabel="Add category" />
        <Dropdown label="Unit of measure" icon={Scale} options={toOptions(UNITS)}
          value={form.unit} onChange={(v) => set('unit', v)} allowCustom customLabel="Add unit"
          hint="Litres for milk, kg for sugar." />
        <Dropdown
          label="Supplier" icon={Truck} options={supplierOptions}
          value={form.supplier} onChange={(v) => set('supplier', v)}
          error={errors.supplier}
          searchable
          allowCustom
          customLabel="Add supplier"
          hint="Pick a saved supplier or type a custom name."
        />
        <Input label="Current stock" icon={Package} type="number" min="0" step="0.1"
          value={form.stock} onChange={(e) => set('stock', e.target.value)} error={errors.stock} />
        <Input label="Reorder level" icon={AlertTriangle} type="number" min="0" step="0.1"
          value={form.reorder} onChange={(e) => set('reorder', e.target.value)} error={errors.reorder}
          hint="Alerts trigger when stock drops here." />
        <Input label={`Unit cost (${config.currency})`} icon={Receipt} type="number" min="0" step="0.01"
          value={form.unitCost} onChange={(e) => set('unitCost', e.target.value)} error={errors.unitCost} />
        <Dropdown
          label="Storage location" icon={Snowflake} options={storageOptions}
          value={form.location} onChange={(v) => set('location', v)}
          searchable
          allowCustom
          customLabel="Add location"
          hint="Pick a room or type a custom location."
        />
        <Input label="Expiry date" icon={AlertTriangle} type="date"
          value={form.expiry} onChange={(e) => set('expiry', e.target.value)}
          className="md:col-span-2" />
      </div>

      <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-cream-200">
        <Button variant="secondary" type="button" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{initial ? 'Save changes' : 'Add material'}</Button>
      </div>
    </form>
  );
}
