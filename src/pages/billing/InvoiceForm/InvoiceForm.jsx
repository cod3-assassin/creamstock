import { useState } from 'react';
import { Receipt, Tag, User, Calendar, Package, Plus, Trash2, CheckCircle2, Link2, Percent } from 'lucide-react';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Dropdown from '../../../components/ui/Dropdown';
import FormIntro from '../../../components/ui/FormIntro';
import { today, addDays, currency, num } from '../../../lib/format';
import { lineTotal, invoiceTotal, nextCode } from '../../../lib/calc';
import { toOptions } from '../../../lib/options';
import { INVOICE_STATUSES } from '../../../data/options';
import { useSettings } from '../../../contexts/SettingsContext';
import { useFactory } from '../../../contexts/FactoryContext';

export default function InvoiceForm({ initial = null, onSubmit, onCancel }) {
  const { config } = useSettings();
  const { products, sales, invoices } = useFactory();

  const [form, setForm] = useState(() => {
    if (initial) {
      return {
        invoiceNo: initial.invoiceNo || '',
        customer: initial.customer || '',
        saleId: initial.saleId || null,
        orderNo: initial.orderNo || '',
        date: initial.date || today(),
        dueDate: initial.dueDate || addDays(today(), 7),
        status: initial.status || 'Pending',
        taxPercent: initial.taxPercent ?? config.taxPercent,
        items: initial.items?.length ? initial.items.map((i) => ({ ...i })) : [{ product: '', qty: 1, rate: 0 }],
        notes: initial.notes || '',
      };
    }
    return {
      invoiceNo: nextCode(invoices, 'invoiceNo', 'INV-2026-', 45),
      customer: '',
      saleId: null,
      orderNo: '',
      date: today(),
      dueDate: addDays(today(), 7),
      status: 'Pending',
      taxPercent: config.taxPercent,
      items: [{ product: products[0]?.name || '', qty: 1, rate: products[0]?.price || 0 }],
      notes: '',
    };
  });
  const [errors, setErrors] = useState({});

  const uninvoicedSales = sales.filter((s) => !s.invoiceId);
  const saleOptions = [
    { value: '', label: 'Standalone invoice (no order link)' },
    ...uninvoicedSales.map((s) => ({
      value: String(s.id),
      label: `${s.orderNo} — ${s.customer}`,
      hint: `${s.items.length} line(s) · ${s.status}`,
    })),
  ];

  const productOptions = [
    { value: '', label: 'Select product' },
    ...products.map((p) => ({ value: p.name, label: p.name, hint: `${p.sku} · ${currency(p.price, config.currency)}` })),
  ];

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setItem = (idx, key, value) =>
    setForm((f) => ({ ...f, items: f.items.map((it, i) => (i === idx ? { ...it, [key]: value } : it)) }));
  const addRow = () => setForm((f) => ({ ...f, items: [...f.items, { product: '', qty: 1, rate: 0 }] }));
  const removeRow = (idx) => setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }));

  const handleLinkSale = (saleIdStr) => {
    if (!saleIdStr) {
      setForm((f) => ({ ...f, saleId: null, orderNo: '' }));
      return;
    }
    const sale = sales.find((s) => String(s.id) === saleIdStr);
    if (!sale) return;
    setForm((f) => ({
      ...f,
      saleId: sale.id,
      orderNo: sale.orderNo,
      customer: sale.customer,
      date: sale.date || f.date,
      dueDate: addDays(sale.date || f.date, 7),
      taxPercent: sale.taxPercent ?? config.taxPercent,
      items: (sale.items || []).map((i) => ({ ...i })),
      notes: f.notes || `Linked to order ${sale.orderNo}.`,
    }));
  };

  const handleProductSelect = (idx, productName) => {
    const p = products.find((x) => x.name === productName);
    setForm((f) => ({
      ...f,
      items: f.items.map((it, i) =>
        i === idx ? { ...it, product: productName, rate: p ? p.price || 0 : it.rate } : it
      ),
    }));
  };

  const { subtotal, tax, total } = invoiceTotal(
    form.items.map((i) => ({ qty: Number(i.qty) || 0, rate: Number(i.rate) || 0 })),
    form.taxPercent
  );

  const validate = () => {
    const e = {};
    if (!form.invoiceNo.trim()) e.invoiceNo = 'Invoice number is required';
    if (!form.customer.trim()) e.customer = 'Customer is required';
    if (form.items.length === 0) e.items = 'Add at least one item';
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
      invoiceNo: form.invoiceNo.trim(),
      customer: form.customer.trim(),
      saleId: form.saleId,
      orderNo: form.orderNo,
      date: form.date,
      dueDate: form.dueDate,
      status: form.status,
      taxPercent: Number(form.taxPercent),
      items: form.items.map((i) => ({ product: i.product, qty: Number(i.qty), rate: Number(i.rate) })),
      notes: form.notes,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FormIntro
        icon={Receipt}
        title={initial ? 'Edit invoice' : 'New invoice'}
        description="Link a pending sale order to auto-fill line items, or create a standalone invoice using your Settings GST rate."
        tone="plum"
      />

      {!initial && uninvoicedSales.length > 0 && (
        <div className="p-3.5 rounded-xl bg-sky-50/80 border border-sky-500/20">
          <Dropdown
            label="Import from uninvoiced sales order (optional)"
            icon={Link2}
            options={saleOptions}
            value={form.saleId ? String(form.saleId) : ''}
            onChange={handleLinkSale}
          />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="Invoice number" icon={Tag} placeholder="e.g. INV-2026-045"
          value={form.invoiceNo} onChange={(e) => set('invoiceNo', e.target.value)} error={errors.invoiceNo} />
        <Input label="Customer" icon={User} placeholder="e.g. FreshMart Retail"
          value={form.customer} onChange={(e) => set('customer', e.target.value)} error={errors.customer} />
        <Input label="Invoice date" icon={Calendar} type="date"
          value={form.date} onChange={(e) => set('date', e.target.value)} />
        <Input label="Due date" icon={Calendar} type="date"
          value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} />
        <Dropdown label="Status" icon={CheckCircle2} options={toOptions(INVOICE_STATUSES)}
          value={form.status} onChange={(v) => set('status', v)} />
        <Input label="Tax %" icon={Percent} type="number" min="0" max="100" step="0.1"
          value={form.taxPercent} onChange={(e) => set('taxPercent', e.target.value)}
          hint={`Default from Settings (${config.taxPercent}%).`} />
      </div>

      <div className="border-t border-cream-200 pt-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-display text-base font-semibold text-cocoa-900">Invoice items</h4>
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-berry-100 text-berry-600 hover:bg-berry-500 hover:text-white transition-colors cursor-pointer"
          >
            <Plus size={12} /> Add item
          </button>
        </div>

        <div className="space-y-2">
          {form.items.map((item, idx) => (
            <div
              key={idx}
              className="grid grid-cols-12 gap-2 items-start p-2.5 rounded-xl bg-cream-100/70 border border-cream-200"
            >
              <div className="col-span-12 sm:col-span-5">
                <Dropdown
                  icon={Package}
                  options={productOptions}
                  value={item.product}
                  onChange={(v) => handleProductSelect(idx, v)}
                  error={errors[`item_${idx}`]}
                  searchable
                  allowCustom
                  customLabel="Add custom item"
                  placeholder="Select or type custom item"
                />
              </div>
              <div className="col-span-4 sm:col-span-2">
                <Input type="number" min="1" placeholder="Qty"
                  value={item.qty} onChange={(e) => setItem(idx, 'qty', e.target.value)}
                  error={errors[`qty_${idx}`]} />
              </div>
              <div className="col-span-4 sm:col-span-2">
                <Input type="number" min="0" step="0.01" placeholder="Rate"
                  value={item.rate} onChange={(e) => setItem(idx, 'rate', e.target.value)} />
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
          ))}
        </div>

        <div className="mt-4 p-4 rounded-xl bg-cream-100 border border-cream-200 space-y-1.5 text-sm">
          <div className="flex justify-between text-cocoa-600">
            <span>Subtotal ({num(form.items.reduce((s, i) => s + Number(i.qty || 0), 0))} units)</span>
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

        <div className="mt-3">
          <Input label="Notes" placeholder="Optional — payment details, remarks"
            value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-4 border-t border-cream-200">
        <Button variant="secondary" type="button" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{initial ? 'Save changes' : 'Create invoice'}</Button>
      </div>
    </form>
  );
}
