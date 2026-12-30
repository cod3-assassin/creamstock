import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Printer, Snowflake, CheckCircle2, Link2 } from 'lucide-react';
import Button from '../../../components/ui/Button';
import Pill from '../../../components/ui/Pill';
import { useToast } from '../../../components/ui/Toast';
import { currency, date } from '../../../lib/format';
import { lineTotal, invoiceTotal } from '../../../lib/calc';
import { useFactory } from '../../../contexts/FactoryContext';
import { useSettings } from '../../../contexts/SettingsContext';

const STATUS_COLOR = { Paid: 'mint', Pending: 'mango', Overdue: 'chili' };

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { invoices, markInvoicePaid } = useFactory();
  const { settings, config } = useSettings();

  const invoice = invoices.find((i) => String(i.id) === String(id));

  if (!invoice) {
    return (
      <div className="p-10 text-center bg-white/80 rounded-2xl border border-cream-200 max-w-md mx-auto mt-10">
        <p className="font-display text-lg text-cocoa-900">Invoice not found</p>
        <p className="text-sm text-cocoa-400 mt-1">It may have been deleted or reset.</p>
        <Link to="/billing" className="text-berry-600 text-sm font-medium mt-4 inline-block hover:underline">
          ← Back to billing
        </Link>
      </div>
    );
  }

  const { subtotal, tax, total } = invoiceTotal(invoice.items, invoice.taxPercent);
  const company = settings.company;

  const handleMarkPaid = () => {
    markInvoicePaid(invoice.id);
    toast.success(`${invoice.invoiceNo} marked as Paid`);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 print:hidden">
        <button
          type="button"
          onClick={() => navigate('/billing')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-cocoa-600 hover:text-berry-600 transition-colors cursor-pointer"
        >
          <ArrowLeft size={15} /> Back to billing
        </button>
        <div className="flex flex-wrap gap-2">
          {invoice.status !== 'Paid' && (
            <Button variant="mint" onClick={handleMarkPaid}>
              <CheckCircle2 size={15} /> Mark as paid
            </Button>
          )}
          <Button onClick={() => window.print()}>
            <Printer size={15} /> Print / PDF
          </Button>
        </div>
      </div>

      <div className="bg-white border border-cream-200 rounded-2xl shadow-card p-5 sm:p-8 lg:p-10 print:shadow-none print:border-0 print:p-2">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-6 border-b border-cream-200">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-berry-500 to-plum-500 text-white flex items-center justify-center shrink-0">
                <Snowflake size={20} />
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-cocoa-900">
                {company.name}
              </h1>
            </div>
            <p className="text-xs text-cocoa-400">{company.tagline}</p>
            <p className="text-xs text-cocoa-500 mt-1">{company.address}</p>
            <p className="text-xs text-cocoa-500">GSTIN: <span className="num">{company.gstin}</span></p>
            <p className="text-xs text-cocoa-500">{company.phone} · {company.email}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-cocoa-400">Tax Invoice</p>
            <p className="font-display text-xl sm:text-2xl font-bold text-cocoa-900 num mt-0.5">{invoice.invoiceNo}</p>
            <div className="flex sm:justify-end gap-2 mt-2">
              <Pill color={STATUS_COLOR[invoice.status] || 'neutral'}>{invoice.status}</Pill>
              {invoice.orderNo && (
                <Pill color="sky">
                  <Link2 size={10} /> {invoice.orderNo}
                </Pill>
              )}
            </div>
          </div>
        </div>

        {/* Meta */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cocoa-400 mb-1">Billed to</p>
            <p className="font-semibold text-base text-cocoa-900">{invoice.customer}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cocoa-400 mb-1">Dates</p>
            <p className="text-sm text-cocoa-900 num">Issued: {date(invoice.date, config.dateFormat)}</p>
            <p className="text-sm text-cocoa-600 num">Due: {date(invoice.dueDate, config.dateFormat)}</p>
          </div>
        </div>

        {/* Items */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[420px]">
            <thead>
              <tr className="border-t-2 border-b border-cream-200 bg-cream-50/70">
                <th className="text-left px-2 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-cocoa-600">Item</th>
                <th className="text-right px-2 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-cocoa-600">Qty</th>
                <th className="text-right px-2 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-cocoa-600">Rate</th>
                <th className="text-right px-2 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-cocoa-600">Amount</th>
              </tr>
            </thead>
            <tbody>
              {(invoice.items || []).map((it, i) => (
                <tr key={i} className="border-b border-cream-200">
                  <td className="px-2 py-3 text-cocoa-900 font-medium">{it.product}</td>
                  <td className="px-2 py-3 text-right num text-cocoa-900">{it.qty}</td>
                  <td className="px-2 py-3 text-right num text-cocoa-600">{currency(it.rate, config.currency)}</td>
                  <td className="px-2 py-3 text-right num font-semibold text-cocoa-900">{currency(lineTotal(it.qty, it.rate), config.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="mt-6 flex justify-end">
          <div className="w-full sm:w-72 space-y-2 text-sm bg-cream-50/70 rounded-xl p-4 border border-cream-200">
            <div className="flex justify-between text-cocoa-600">
              <span>Subtotal</span>
              <span className="num">{currency(subtotal, config.currency)}</span>
            </div>
            <div className="flex justify-between text-cocoa-600">
              <span>GST ({invoice.taxPercent}%)</span>
              <span className="num">{currency(tax, config.currency)}</span>
            </div>
            <div className="flex justify-between pt-2.5 border-t-2 border-cocoa-900 text-lg font-display font-bold text-cocoa-900">
              <span>Total</span>
              <span className="num">{currency(total, config.currency)}</span>
            </div>
          </div>
        </div>

        {invoice.notes && (
          <div className="mt-8 pt-4 border-t border-cream-200">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cocoa-400 mb-1">Notes</p>
            <p className="text-sm text-cocoa-600 italic">{invoice.notes}</p>
          </div>
        )}

        <div className="mt-10 pt-6 border-t border-cream-200 text-center text-xs text-cocoa-400">
          Thank you for your business — {company.name}
        </div>
      </div>
    </div>
  );
}
