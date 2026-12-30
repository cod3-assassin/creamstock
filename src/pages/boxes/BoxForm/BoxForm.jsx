import { useState } from 'react';
import { Tag, Boxes, Package, Scale, AlertTriangle, Receipt, Layers } from 'lucide-react';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Dropdown from '../../../components/ui/Dropdown';
import FormIntro from '../../../components/ui/FormIntro';
import { toOptions } from '../../../lib/options';
import { PACKAGING_TYPES, PACKAGING_MATERIALS, PACKAGING_SIZES } from '../../../data/options';
import { useSettings } from '../../../contexts/SettingsContext';

const EMPTY = {
  name: '', type: 'Single Box', holds: '', size: '500ml', capacity: 1,
  stock: 0, reorder: 100, cost: 0, material: 'Paperboard',
};

export default function BoxForm({ initial = null, onSubmit, onCancel }) {
  const { config } = useSettings();
  const [form, setForm] = useState(() => (initial ? { ...EMPTY, ...initial } : EMPTY));
  const [errors, setErrors] = useState({});

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.holds?.trim()) e.holds = 'Tell us what this packaging holds';
    if (Number(form.capacity) < 1) e.capacity = 'Capacity must be at least 1';
    if (Number(form.stock) < 0) e.stock = 'Stock cannot be negative';
    if (Number(form.reorder) < 0) e.reorder = 'Reorder cannot be negative';
    if (Number(form.cost) < 0) e.cost = 'Cost cannot be negative';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      ...form,
      capacity: Number(form.capacity),
      stock: Number(form.stock),
      reorder: Number(form.reorder),
      cost: Number(form.cost),
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <FormIntro
        icon={Layers}
        title={initial ? 'Edit packaging' : 'Add a packaging type'}
        description="Packaging is auto-deducted when linked to production batches or dispatched sales orders."
        tone="mango"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input label="Packaging name" icon={Tag} placeholder="e.g. Kulfi Carry Bag (24 pcs)"
          value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} />
        <Dropdown label="Packaging type" icon={Layers} options={toOptions(PACKAGING_TYPES)}
          value={form.type} onChange={(v) => set('type', v)} allowCustom customLabel="Add type" />
        <Input label="What does it hold?" icon={Package} placeholder="e.g. 24 × kulfi pieces"
          value={form.holds} onChange={(e) => set('holds', e.target.value)} error={errors.holds} />
        <Dropdown label="Material" icon={Boxes} options={toOptions(PACKAGING_MATERIALS)}
          value={form.material} onChange={(v) => set('material', v)} allowCustom customLabel="Add material" />
        <Dropdown label="Fits product size" icon={Scale} options={toOptions(PACKAGING_SIZES)}
          value={form.size} onChange={(v) => set('size', v)} allowCustom customLabel="Add size" />
        <Input label="Capacity" icon={Package} type="number" min="1"
          value={form.capacity} onChange={(e) => set('capacity', e.target.value)} error={errors.capacity}
          hint="Units that fit in one pack." />
        <Input label="Current stock" icon={Package} type="number" min="0"
          value={form.stock} onChange={(e) => set('stock', e.target.value)} error={errors.stock} />
        <Input label="Reorder level" icon={AlertTriangle} type="number" min="0"
          value={form.reorder} onChange={(e) => set('reorder', e.target.value)} error={errors.reorder} />
        <Input label={`Cost per pack (${config.currency})`} icon={Receipt} type="number" min="0" step="0.01"
          value={form.cost} onChange={(e) => set('cost', e.target.value)} error={errors.cost}
          className="md:col-span-2" />
      </div>

      <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-cream-200">
        <Button variant="secondary" type="button" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{initial ? 'Save changes' : 'Add packaging'}</Button>
      </div>
    </form>
  );
}
