import { useState } from 'react';
import { Tag, Receipt, Boxes, Scale, Package, AlertTriangle } from 'lucide-react';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Dropdown from '../../../components/ui/Dropdown';
import FormIntro from '../../../components/ui/FormIntro';
import { toOptions } from '../../../lib/options';
import { marginPercent } from '../../../lib/calc';
import { PRODUCT_FLAVOURS, PRODUCT_SIZES, PRODUCT_UNITS } from '../../../data/options';
import { useSettings } from '../../../contexts/SettingsContext';

const EMPTY = {
  name: '', sku: '', flavour: 'Vanilla', size: '500ml', unit: 'tub',
  stock: 0, reorder: 60, price: 0, cost: 0,
};

export default function ProductForm({ initial = null, onSubmit, onCancel }) {
  const { config } = useSettings();
  const [form, setForm] = useState(() => (initial ? { ...EMPTY, ...initial } : EMPTY));
  const [errors, setErrors] = useState({});

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.sku.trim()) e.sku = 'Product code is required';
    if (Number(form.price) <= 0) e.price = 'Price must be greater than 0';
    if (Number(form.cost) < 0) e.cost = 'Cost cannot be negative';
    if (Number(form.stock) < 0) e.stock = 'Stock cannot be negative';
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
      price: Number(form.price),
      cost: Number(form.cost),
    });
  };

  const margin = marginPercent(form.price, form.cost);

  return (
    <form onSubmit={handleSubmit}>
      <FormIntro
        icon={Package}
        title={initial ? 'Edit product' : 'Add a finished product'}
        description="Renaming a product updates linked production batches, sales orders, and invoices automatically."
        tone="plum"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input label="Product name" icon={Tag} placeholder="e.g. Vanilla Scoop"
          value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} />
        <Input label="Product code" icon={Receipt} placeholder="e.g. VAN-500"
          value={form.sku} onChange={(e) => set('sku', e.target.value)} error={errors.sku} />
        <Dropdown label="Flavour" icon={Boxes} options={toOptions(PRODUCT_FLAVOURS)}
          value={form.flavour} onChange={(v) => set('flavour', v)} allowCustom customLabel="Add flavour" />
        <Dropdown label="Pack size" icon={Scale} options={toOptions(PRODUCT_SIZES)}
          value={form.size} onChange={(v) => set('size', v)} allowCustom customLabel="Add size" />
        <Dropdown label="Unit" icon={Package} options={toOptions(PRODUCT_UNITS)}
          value={form.unit} onChange={(v) => set('unit', v)} allowCustom customLabel="Add unit" />
        <Input label="Current stock" icon={Package} type="number" min="0"
          value={form.stock} onChange={(e) => set('stock', e.target.value)} error={errors.stock} />
        <Input label="Reorder level" icon={AlertTriangle} type="number" min="0"
          value={form.reorder} onChange={(e) => set('reorder', e.target.value)} />
        <Input label={`Selling price (${config.currency})`} icon={Receipt} type="number" min="0" step="0.01"
          value={form.price} onChange={(e) => set('price', e.target.value)} error={errors.price} />
        <Input label={`Cost price (${config.currency})`} icon={Receipt} type="number" min="0" step="0.01"
          value={form.cost} onChange={(e) => set('cost', e.target.value)} error={errors.cost}
          className="md:col-span-2" />
      </div>

      {Number(form.price) > 0 && (
        <div className="mt-4 p-3 rounded-xl bg-cream-100 border border-cream-200 flex items-center justify-between text-sm">
          <span className="text-cocoa-600">Profit margin per unit</span>
          <span className={`num font-bold ${margin >= 40 ? 'text-mint-600' : margin >= 25 ? 'text-mango-600' : 'text-chili-600'}`}>
            {config.currency}{(Number(form.price) - Number(form.cost)).toFixed(0)} ({margin}%)
          </span>
        </div>
      )}

      <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-cream-200">
        <Button variant="secondary" type="button" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{initial ? 'Save changes' : 'Add product'}</Button>
      </div>
    </form>
  );
}
