import { useState } from 'react';
import {
  TrendingUp, Tag, User, Calendar, Plus, Trash2,
  CheckCircle2, Snowflake, Boxes, Info, Percent,
} from 'lucide-react';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Dropdown from '../../../components/ui/Dropdown';
import FormIntro from '../../../components/ui/FormIntro';
import { today, currency, num } from '../../../lib/format';
import { lineTotal, invoiceTotal, nextCode, sum } from '../../../lib/calc';
import { toOptions } from '../../../lib/options';
import { SALE_STATUSES } from '../../../data/options';
import { useFactory } from '../../../contexts/FactoryContext';
import { useSettings } from '../../../contexts/SettingsContext';

export default function SaleForm({ initial = null, onSubmit, onCancel }) {
  const { products, boxes, storage, sales } = useFactory();
  const { config } = useSettings();

  const [form, setForm] = useState(() => {
    if (initial) {
      return {
        orderNo: initial.orderNo || '',
        customer: initial.customer || '',
        date: initial.date || today(),
        status: initial.status || 'Pending',
        taxPercent: initial.taxPercent ?? config.taxPercent,
        storageLocation: initial.storageLocation || '',
        boxUsedId: initial.boxUsedId ? String(initial.boxUsedId) : (initial.boxUsedName || ''),
        boxUsedQty: initial.boxUsedQty ?? 0,
        items: initial.items?.length ? initial.items.map((i) => ({ ...i })) : [{ product: '', qty: 1, rate: 0 }],
      };
    }
    return {
      orderNo: nextCode(sales, 'orderNo', 'SO-', 1042),
      customer: '',
      date: today(),
      status: 'Pending',
      taxPercent: config.taxPercent,
      storageLocation: storage[0]?.name || '',
      boxUsedId: '',
      boxUsedQty: 0,
      items: [{ product: products[0]?.name || '', qty: 10, rate: products[0]?.price || 0 }],
    };
  });
  const [errors, setErrors] = useState({});

  const productOptions = [
    { value: '', label: 'Select product' },
    ...products.map((p) => ({
      value: p.name,
      label: p.name,
      hint: `${p.sku} · ${num(p.stock)} ${p.unit} in stock · ${currency(p.price, config.currency)}`,
    })),
  ];

  const storageOptions = [
    { value: '', label: 'Do not adjust storage' },
    ...storage.map((s) => ({ value: s.name, label: s.name, hint: `${num(s.used)} / ${num(s.capacity)} used` })),
  ];

  const boxOptions = [
    { value: '', label: 'None / unpackaged' },
    ...boxes.map((b) => ({ value: String(b.id), label: b.name, hint: `${num(b.stock)} pcs · holds ${b.capacity}` })),
  ];

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setItem = (idx, key, value) =>
    setForm((f) => ({ ...f, items: f.items.map((it, i) => (i === idx ? { ...it, [key]: value } : it)) }));
  const addRow = () => setForm((f) => ({ ...f, items: [...f.items, { product: '', qty: 1, rate: 0 }] }));
  const removeRow = (idx) => setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }));

  const handleProductSelect = (idx, productName) => {
    const p = products.find((x) => x.name === productName);
    setForm((f) => ({
      ...f,
      items: f.items.map((it, i) =>
        i === idx ? { ...it, product: productName, rate: p ? p.price || 0 : it.rate } : it
      ),
    }));
  };

  const selectedBox = boxes.find((b) => String(b.id) === String(form.boxUsedId));
  const totalQty = sum(form.items, 'qty');

  const autoCalcBoxes = () => {
    if (!selectedBox || totalQty <= 0) return;
    set('boxUsedQty', Math.ceil(totalQty / Math.max(Number(selectedBox.capacity || 1), 1)));
  };

  const { subtotal, tax, total } = invoiceTotal(
    form.items.map((i) => ({ qty: Number(i.qty) || 0, rate: Number(i.rate) || 0 })),
    form.taxPercent
  );

  const validate = () => {
    const e = {};
    if (!form.orderNo.trim()) e.orderNo = 'Order number is required';
    if (!form.customer.trim()) e.customer = 'Customer is required';
    if (form.items.length === 0) e.items = 'Add at least one product';
    form.items.forEach((it, i) => {
      if (!it.product) e[`item_${i}`] = 'Select a product';
      if (Number(it.qty) <= 0) e[`qty_${i}`] = 'Qty must be > 0';
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      orderNo: form.orderNo.trim(),
      customer: form.customer.trim(),
      date: form.date,
      status: form.status,
      taxPercent: Number(form.taxPercent),
      storageLocation: form.storageLocation,
      boxUsedId: selectedBox ? selectedBox.id : null,
      boxUsedName: selectedBox ? selectedBox.name : (form.boxUsedId || ''),
      boxUsedQty: form.boxUsedId ? Number(form.boxUsedQty || 0) : 0,
      items: form.items.map((i) => ({ product: i.product, qty: Number(i.qty), rate: Number(i.rate) })),
    });
  };

  const willDeduct = form.status === 'Dispatched' || form.status === 'Delivered';

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FormIntro
        icon={TrendingUp}
        title={initial ? 'Edit order' : 'New sale order'}
        description="Setting status to Dispatched or Delivered automatically deducts product stock, packaging boxes, and frees storage capacity."
        tone="berry"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Input label="Order number" icon={Tag} placeholder="e.g. SO-1046"
          value={form.orderNo} onChange={(e) => set('orderNo', e.target.value)} error={errors.orderNo} />
        <Input label="Customer" icon={User} placeholder="e.g. FreshMart Retail"
          value={form.customer} onChange={(e) => set('customer', e.target.value)} error={errors.customer}
          className="sm:col-span-1 lg:col-span-2" />
        <Input label="Order date" icon={Calendar} type="date"
          value={form.date} onChange={(e) => set('date', e.target.value)} />
        <Dropdown label="Status" icon={CheckCircle2} options={toOptions(SALE_STATUSES)}
          value={form.status} onChange={(v) => set('status', v)} />
        <Input label="Tax %" icon={Percent} type="number" min="0" max="100" step="0.1"
          value={form.taxPercent} onChange={(e) => set('taxPercent', e.target.value)}
          hint={`Default ${config.taxPercent}% from Settings`} />
      </div>

      {/* Dispatch storage + packaging */}
      <div className="glass-panel rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Dropdown label="Dispatch from storage" icon={Snowflake} options={storageOptions}
          value={form.storageLocation} onChange={(v) => set('storageLocation', v)}
          allowCustom customLabel="Add location" />
        <Dropdown label="Packaging used" icon={Boxes} options={boxOptions}
          value={form.boxUsedId} onChange={(v) => set('boxUsedId', v)}
          allowCustom customLabel="Add packaging" />
        <div>
          <Input label="Packs qty" type="number" min="0"
            value={form.boxUsedQty} onChange={(e) => set('boxUsedQty', e.target.value)} />
          {selectedBox && totalQty > 0 && (
            <button type="button" onClick={autoCalcBoxes} className="text-[11px] font-medium text-berry-600 hover:underline mt-1 cursor-pointer">
              Auto-calc ({Math.ceil(totalQty / Math.max(Number(selectedBox.capacity || 1), 1))} packs)
            </button>
          )}
        </div>
      </div>

      <div className="border-t border-cream-200 pt-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-display text-base font-semibold text-cocoa-900">Order items</h4>
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-berry-100 text-berry-600 hover:bg-berry-500 hover:text-white transition-colors cursor-pointer"
          >
            <Plus size={12} /> Add item
          </button>
        </div>

        <div className="space-y-2">
          {form.items.map((item, idx) => {
            const p = products.find((x) => x.name === item.product);
            const overStock = p && Number(item.qty) > Number(p.stock);
            return (
              <div
                key={idx}
                className="grid grid-cols-12 gap-2 items-start p-2.5 rounded-xl bg-cream-100/70 border border-cream-200"
              >
                <div className="col-span-12 sm:col-span-5">
                  <Dropdown
                    options={productOptions}
                    value={item.product}
                    onChange={(v) => handleProductSelect(idx, v)}
                    error={errors[`item_${idx}`]}
                    searchable
                    allowCustom
                    customLabel="Add product"
                    placeholder="Select or type custom item"
                    hint={p ? `${num(p.stock)} ${p.unit} available` : item.product ? 'Custom item' : undefined}
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <Input
                    type="number"
                    min="1"
                    placeholder="Qty"
                    value={item.qty}
                    onChange={(e) => setItem(idx, 'qty', e.target.value)}
                    error={errors[`qty_${idx}`] || (overStock && willDeduct ? 'Exceeds stock' : undefined)}
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Rate"
                    value={item.rate}
                    onChange={(e) => setItem(idx, 'rate', e.target.value)}
                  />
                </div>
                <div className="col-span-3 sm:col-span-2 flex items-center h-[38px] text-xs sm:text-sm num font-semibold text-cocoa-900">
                  {currency(lineTotal(Number(item.qty) || 0, Number(item.rate) || 0), config.currency)}
                </div>
                <div className="col-span-1 flex items-center h-[38px]">
                  {form.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow(idx)}
                      className="w-8 h-8 rounded-md text-chili-500 hover:bg-chili-100 flex items-center justify-center cursor-pointer"
                      aria-label="Remove item"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 p-4 rounded-xl bg-cream-100 border border-cream-200 space-y-1.5 text-sm">
          <div className="flex justify-between text-cocoa-600">
            <span>Subtotal ({num(totalQty)} units)</span>
            <span className="num">{currency(subtotal, config.currency)}</span>
          </div>
          <div className="flex justify-between text-cocoa-600">
            <span>GST ({form.taxPercent}%)</span>
            <span className="num">{currency(tax, config.currency)}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-cream-300 text-base font-bold text-cocoa-900">
            <span>Total</span>
            <span className="num">{currency(total, config.currency)}</span>
          </div>
        </div>
      </div>

      <div className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
        willDeduct ? 'bg-sky-50 border-sky-500/20 text-sky-600' : 'bg-cream-100 border-cream-200 text-cocoa-600'
      }`}>
        <Info size={14} className="shrink-0" />
        <span>
          {willDeduct
            ? `Saving as ${form.status} will deduct ${num(totalQty)} units from Products${form.storageLocation ? ` and free space in ${form.storageLocation}` : ''}${selectedBox && Number(form.boxUsedQty) > 0 ? `, plus -${form.boxUsedQty} ${selectedBox.name}` : ''}.`
            : 'Pending orders reserve nothing yet. Change status to Dispatched or click Dispatch on the table to deduct stock.'}
        </span>
      </div>

      <div className="flex justify-end gap-2 pt-4 border-t border-cream-200">
        <Button variant="secondary" type="button" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{initial ? 'Save changes' : 'Create order'}</Button>
      </div>
    </form>
  );
}
