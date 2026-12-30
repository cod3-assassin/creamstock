import { useState } from 'react';
import {
  Factory, Tag, Calendar, Scale, Package, AlertTriangle,
  FileText, CheckCircle2, Snowflake, Boxes, Plus, Trash2, Info,
} from 'lucide-react';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Dropdown from '../../../components/ui/Dropdown';
import FormIntro from '../../../components/ui/FormIntro';
import { today, num } from '../../../lib/format';
import { nextCode, yieldPercent } from '../../../lib/calc';
import { toOptions } from '../../../lib/options';
import { PRODUCTION_STATUSES } from '../../../data/options';
import { useFactory } from '../../../contexts/FactoryContext';

export default function ProductionForm({ initial = null, onSubmit, onCancel }) {
  const { products, rawMaterials, boxes, storage, production } = useFactory();

  const [form, setForm] = useState(() => {
    if (initial) {
      return {
        batchNo: initial.batchNo || '',
        product: initial.product || products[0]?.name || '',
        date: initial.date || today(),
        inputKg: initial.inputKg ?? 0,
        outputUnits: initial.outputUnits ?? 0,
        wastage: initial.wastage ?? 0,
        status: initial.status || 'Draft',
        storageLocation: initial.storageLocation || '',
        packagingId: initial.packagingId ? String(initial.packagingId) : (initial.packagingName || ''),
        packagingQty: initial.packagingQty ?? 0,
        rawMaterialsUsed: Array.isArray(initial.rawMaterialsUsed) ? initial.rawMaterialsUsed : [],
        notes: initial.notes || '',
      };
    }
    return {
      batchNo: nextCode(production, 'batchNo', 'B-2026-', 101),
      product: products[0]?.name || '',
      date: today(),
      inputKg: 100,
      outputUnits: 190,
      wastage: 0,
      status: 'Completed',
      storageLocation: storage[0]?.name || '',
      packagingId: boxes[0]?.id ? String(boxes[0].id) : '',
      packagingQty: 190,
      rawMaterialsUsed: [],
      notes: '',
    };
  });
  const [errors, setErrors] = useState({});

  const productOptions = products.map((p) => ({
    value: p.name,
    label: p.name,
    hint: `${p.sku} · ${num(p.stock)} ${p.unit} in stock`,
  }));

  const storageOptions = [
    { value: '', label: 'Do not update storage' },
    ...storage.map((s) => ({
      value: s.name,
      label: s.name,
      hint: `${num(Math.max(s.capacity - s.used, 0))} free · ${s.temp}°C`,
    })),
  ];

  const boxOptions = [
    { value: '', label: 'None / unpackaged' },
    ...boxes.map((b) => ({
      value: String(b.id),
      label: b.name,
      hint: `${num(b.stock)} pcs · holds ${b.capacity}`,
    })),
  ];

  const rawOptions = [
    { value: '', label: 'Select ingredient' },
    ...rawMaterials.map((m) => ({
      value: String(m.id),
      label: m.name,
      hint: `${num(m.stock)} ${m.unit} available`,
    })),
  ];

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const addRawRow = () =>
    setForm((f) => ({
      ...f,
      rawMaterialsUsed: [...f.rawMaterialsUsed, { materialId: '', name: '', qty: 0 }],
    }));

  const updateRawRow = (idx, field, val) => {
    setForm((f) => ({
      ...f,
      rawMaterialsUsed: f.rawMaterialsUsed.map((row, i) => {
        if (i !== idx) return row;
        if (field === 'materialId') {
          const mat = rawMaterials.find((m) => String(m.id) === String(val));
          if (mat) {
            return { ...row, materialId: mat.id, name: mat.name };
          }
          // Custom raw material name entered
          return { ...row, materialId: '', name: val };
        }
        return { ...row, [field]: val };
      }),
    }));
  };

  const removeRawRow = (idx) =>
    setForm((f) => ({
      ...f,
      rawMaterialsUsed: f.rawMaterialsUsed.filter((_, i) => i !== idx),
    }));

  const selectedBox = boxes.find((b) => String(b.id) === String(form.packagingId));

  const autoCalcPackaging = () => {
    if (!selectedBox || Number(form.outputUnits) <= 0) return;
    const needed = Math.ceil(Number(form.outputUnits) / Math.max(Number(selectedBox.capacity || 1), 1));
    set('packagingQty', needed);
  };

  const validate = () => {
    const e = {};
    if (!form.batchNo.trim()) e.batchNo = 'Batch number is required';
    if (!form.product) e.product = 'Select a product';
    if (Number(form.inputKg) <= 0) e.inputKg = 'Input must be greater than 0';
    if (form.status === 'Completed' && Number(form.outputUnits) <= 0) {
      e.outputUnits = 'Completed batches need an output count';
    }
    if (Number(form.wastage) < 0) e.wastage = 'Wastage cannot be negative';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const cleanedRaw = form.rawMaterialsUsed
      .filter((r) => (r.materialId || r.name) && Number(r.qty) > 0)
      .map((r) => ({ materialId: Number(r.materialId) || null, name: r.name, qty: Number(r.qty) }));

    onSubmit({
      batchNo: form.batchNo.trim(),
      product: form.product,
      date: form.date,
      inputKg: Number(form.inputKg),
      outputUnits: Number(form.outputUnits),
      wastage: Number(form.wastage),
      status: form.status,
      storageLocation: form.storageLocation,
      packagingId: selectedBox ? selectedBox.id : null,
      packagingName: selectedBox ? selectedBox.name : (form.packagingId || ''),
      packagingQty: form.packagingId ? Number(form.packagingQty || 0) : 0,
      rawMaterialsUsed: cleanedRaw,
      notes: form.notes,
    });
  };

  const yieldPct = yieldPercent(form.outputUnits, form.inputKg);

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FormIntro
        icon={Factory}
        title={initial ? 'Edit batch run' : 'Log a production batch'}
        description="Completing a batch automatically adds units to Product stock, deducts Raw Materials & Packaging, and updates Storage capacity."
        tone="mango"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="Batch number" icon={Tag} placeholder="e.g. B-2026-106"
          value={form.batchNo} onChange={(e) => set('batchNo', e.target.value)} error={errors.batchNo} />
        <Dropdown label="Product" icon={Package} options={productOptions}
          value={form.product} onChange={(v) => set('product', v)} error={errors.product}
          searchable allowCustom customLabel="Add product" />
        <Input label="Date" icon={Calendar} type="date"
          value={form.date} onChange={(e) => set('date', e.target.value)} />
        <Dropdown label="Status" icon={CheckCircle2} options={toOptions(PRODUCTION_STATUSES)}
          value={form.status} onChange={(v) => set('status', v)} />
        <Input label="Input (kg of mix)" icon={Scale} type="number" min="0" step="0.1"
          value={form.inputKg} onChange={(e) => set('inputKg', e.target.value)} error={errors.inputKg} />
        <Input label="Output (units produced)" icon={Package} type="number" min="0"
          value={form.outputUnits} onChange={(e) => set('outputUnits', e.target.value)} error={errors.outputUnits} />
        <Input label="Wastage (units)" icon={AlertTriangle} type="number" min="0"
          value={form.wastage} onChange={(e) => set('wastage', e.target.value)} error={errors.wastage} />
        <Dropdown label="Store finished units in" icon={Snowflake} options={storageOptions}
          value={form.storageLocation} onChange={(v) => set('storageLocation', v)}
          searchable allowCustom customLabel="Add location" />
      </div>

      {/* Packaging link */}
      <div className="p-4 rounded-xl bg-cream-100/80 border border-cream-200 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display text-sm font-semibold text-cocoa-900 flex items-center gap-1.5">
            <Boxes size={15} className="text-berry-500" /> Packaging Consumed
          </h4>
          {selectedBox && Number(form.outputUnits) > 0 && (
            <button
              type="button"
              onClick={autoCalcPackaging}
              className="text-[11px] font-medium text-berry-600 hover:underline cursor-pointer"
            >
              Auto-calc ({Math.ceil(Number(form.outputUnits) / Math.max(Number(selectedBox.capacity || 1), 1))} packs)
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Dropdown
            options={boxOptions}
            value={form.packagingId}
            onChange={(v) => set('packagingId', v)}
            className="sm:col-span-2"
            placeholder="Select or type custom packaging"
            allowCustom
            customLabel="Add packaging"
          />
          <Input
            type="number"
            min="0"
            placeholder="Qty used"
            value={form.packagingQty}
            onChange={(e) => set('packagingQty', e.target.value)}
            hint={selectedBox ? `${num(selectedBox.stock)} available` : undefined}
          />
        </div>
      </div>

      {/* Raw materials consumed */}
      <div className="p-4 rounded-xl bg-cream-100/80 border border-cream-200 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display text-sm font-semibold text-cocoa-900 flex items-center gap-1.5">
            <Package size={15} className="text-mint-600" /> Raw Materials Used (optional)
          </h4>
          <button
            type="button"
            onClick={addRawRow}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-mint-100 text-mint-600 hover:bg-mint-500 hover:text-white transition-colors cursor-pointer"
          >
            <Plus size={12} /> Add ingredient
          </button>
        </div>

        {form.rawMaterialsUsed.length === 0 ? (
          <p className="text-xs text-cocoa-400">No ingredients linked yet. Add them to auto-deduct from raw material stock.</p>
        ) : (
          <div className="space-y-2">
            {form.rawMaterialsUsed.map((row, idx) => {
              const mat = rawMaterials.find((m) => String(m.id) === String(row.materialId));
              const insufficient = mat && Number(row.qty) > Number(mat.stock);
              return (
                <div key={idx} className="grid grid-cols-12 gap-2 items-start">
                  <div className="col-span-7 sm:col-span-7">
                    <Dropdown
                      options={rawOptions}
                      value={row.materialId ? String(row.materialId) : (row.name || '')}
                      onChange={(v) => updateRawRow(idx, 'materialId', v)}
                      searchable
                      allowCustom
                      customLabel="Add ingredient"
                      placeholder="Select or type ingredient"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-4">
                    <Input
                      type="number"
                      min="0"
                      step="0.1"
                      placeholder={mat ? mat.unit : 'Qty'}
                      value={row.qty}
                      onChange={(e) => updateRawRow(idx, 'qty', e.target.value)}
                      error={insufficient ? `Only ${num(mat.stock)} ${mat.unit}` : undefined}
                    />
                  </div>
                  <div className="col-span-1 flex items-center h-[38px]">
                    <button
                      type="button"
                      onClick={() => removeRawRow(idx)}
                      className="w-8 h-8 rounded-md text-chili-500 hover:bg-chili-100 flex items-center justify-center cursor-pointer"
                      aria-label="Remove ingredient"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Input label="Notes" icon={FileText} placeholder="Optional — QC notes, temperature observations"
        value={form.notes} onChange={(e) => set('notes', e.target.value)} />

      {/* Live factory impact preview */}
      <div className={`p-3.5 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 ${
        form.status === 'Completed'
          ? 'bg-mint-50 border-mint-500/25 text-mint-700'
          : 'bg-cream-100 border-cream-300 text-cocoa-600'
      }`}>
        <div className="flex items-start gap-2">
          <Info size={15} className="shrink-0 mt-0.5 text-mint-600" />
          <div>
            <p className="font-semibold text-cocoa-900">
              {form.status === 'Completed' ? 'Inventory changes on save' : 'Preview (applied on completion)'}
            </p>
            <p className="mt-0.5 text-cocoa-600">
              +{num(form.outputUnits)} {form.product || 'product'}
              {form.storageLocation ? ` · +${num(form.outputUnits)} in ${form.storageLocation}` : ''}
              {selectedBox && Number(form.packagingQty) > 0 ? ` · -${num(form.packagingQty)} ${selectedBox.name}` : ''}
              {form.rawMaterialsUsed.filter((r) => Number(r.qty) > 0).length > 0
                ? ` · -${form.rawMaterialsUsed.filter((r) => Number(r.qty) > 0).length} raw material(s)`
                : ''}
            </p>
          </div>
        </div>
        {Number(form.inputKg) > 0 && Number(form.outputUnits) > 0 && (
          <span className={`num font-bold shrink-0 px-2.5 py-1 rounded-full bg-white border ${
            yieldPct >= 90 ? 'text-mint-600 border-mint-500/20' : yieldPct >= 70 ? 'text-mango-600 border-mango-500/20' : 'text-chili-600 border-chili-500/20'
          }`}>
            {yieldPct}% yield
          </span>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-4 border-t border-cream-200">
        <Button variant="secondary" type="button" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{initial ? 'Save changes' : 'Save batch'}</Button>
      </div>
    </form>
  );
}
