import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package, TrendingUp, Factory, AlertTriangle, Wallet, Snowflake,
  Download, Clock, Receipt, Gauge, Truck, CheckCircle2, BarChart3,
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend, LineChart, Line, ReferenceLine,
} from 'recharts';
import PageHeader from '../../components/layout/PageHeader';
import Pill from '../../components/ui/Pill';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Dropdown from '../../components/ui/Dropdown';
import StatCard from '../../components/ui/StatCard';
import { useToast } from '../../components/ui/Toast';
import { useFactory } from '../../contexts/FactoryContext';
import { useSettings } from '../../contexts/SettingsContext';
import { currency, num, date, daysLeft } from '../../lib/format';
import { invoiceTotal, stockValue, stockTarget, yieldPercent, marginPercent } from '../../lib/calc';

const CHART_COLORS = [
  'var(--color-berry-500)',
  'var(--color-mint-500)',
  'var(--color-sky-500)',
  'var(--color-mango-500)',
  'var(--color-plum-500)',
  'var(--color-chili-500)',
];

const tooltipStyle = {
  background: 'var(--glass-bg-strong)',
  backdropFilter: 'blur(14px)',
  border: '1px solid var(--glass-outline)',
  borderRadius: 'var(--radius-md)',
  fontSize: 12,
  fontFamily: 'var(--font-sans)',
  color: 'var(--color-cocoa-900)',
  boxShadow: 'var(--shadow-card)',
};

const legendFormatter = (value) => (
  <span style={{ color: 'var(--color-cocoa-600)' }}>{value}</span>
);

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'production', label: 'Production & Yield', icon: Factory },
  { id: 'inventory', label: 'Inventory & Storage', icon: Snowflake },
  { id: 'sales', label: 'Sales & Billing', icon: Receipt },
];

const RANGE_OPTIONS = [
  { value: 'all', label: 'All Time' },
  { value: '7', label: 'Last 7 Days' },
  { value: '30', label: 'Last 30 Days' },
];

const downloadCsv = (filename, headers, rows) => {
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export default function Reports() {
  const toast = useToast();
  const { rawMaterials, products, boxes, production, storage, sales, invoices, lowStockItems, stats } = useFactory();
  const { config } = useSettings();

  const [activeTab, setActiveTab] = useState('overview');
  const [range, setRange] = useState('all');

  const cutoffTime = useMemo(() => {
    if (range === 'all') return null;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - Number(range));
    cutoff.setHours(0, 0, 0, 0);
    return cutoff.getTime();
  }, [range]);

  const filteredProd = useMemo(
    () =>
      cutoffTime === null
        ? production
        : production.filter((p) => {
            const t = new Date(p.date).getTime();
            return !Number.isNaN(t) && t >= cutoffTime;
          }),
    [production, cutoffTime]
  );

  const filteredSales = useMemo(
    () =>
      cutoffTime === null
        ? sales
        : sales.filter((s) => {
            const t = new Date(s.date).getTime();
            return !Number.isNaN(t) && t >= cutoffTime;
          }),
    [sales, cutoffTime]
  );

  const filteredInvoices = useMemo(
    () =>
      cutoffTime === null
        ? invoices
        : invoices.filter((i) => {
            const t = new Date(i.date).getTime();
            return !Number.isNaN(t) && t >= cutoffTime;
          }),
    [invoices, cutoffTime]
  );

  const costByProduct = useMemo(() => {
    const map = {};
    products.forEach((p) => { map[p.name] = Number(p.cost || 0); });
    return map;
  }, [products]);

  // ── Period financial metrics ─────────────────────────
  const fin = useMemo(() => {
    const totalInvoiced = filteredInvoices.reduce((s, i) => s + invoiceTotal(i.items, i.taxPercent).total, 0);
    const paid = filteredInvoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + invoiceTotal(i.items, i.taxPercent).total, 0);
    const overdue = filteredInvoices.filter((i) => i.status === 'Overdue').reduce((s, i) => s + invoiceTotal(i.items, i.taxPercent).total, 0);
    const pending = Math.max(totalInvoiced - paid - overdue, 0);
    const collectionRate = totalInvoiced > 0 ? Math.round((paid / totalInvoiced) * 100) : 0;

    let grossProfit = 0;
    filteredInvoices.forEach((inv) => {
      (inv.items || []).forEach((it) => {
        const unitCost = costByProduct[it.product] ?? 0;
        grossProfit += (Number(it.rate || 0) - unitCost) * Number(it.qty || 0);
      });
    });

    const avgOrderVal = filteredSales.length > 0
      ? filteredSales.reduce((s, o) => s + invoiceTotal(o.items, o.taxPercent ?? config.taxPercent).total, 0) / filteredSales.length
      : 0;

    return { totalInvoiced, paid, pending, overdue, collectionRate, grossProfit, avgOrderVal };
  }, [filteredInvoices, filteredSales, costByProduct, config.taxPercent]);

  // ── Product profitability table & chart ──────────────
  const productProfitability = useMemo(() => {
    const map = {};
    filteredInvoices.forEach((inv) => {
      (inv.items || []).forEach((it) => {
        const qty = Number(it.qty || 0);
        const revenue = qty * Number(it.rate || 0);
        const cost = qty * (costByProduct[it.product] ?? 0);
        if (!map[it.product]) {
          map[it.product] = { name: it.product, qty: 0, revenue: 0, cost: 0, profit: 0 };
        }
        map[it.product].qty += qty;
        map[it.product].revenue += revenue;
        map[it.product].cost += cost;
        map[it.product].profit += revenue - cost;
      });
    });
    return Object.values(map)
      .map((r) => ({ ...r, margin: marginPercent(r.revenue, r.cost) }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [filteredInvoices, costByProduct]);

  // ── Production analytics ─────────────────────────────
  const prodStats = useMemo(() => {
    const totalInputKg = filteredProd.reduce((s, p) => s + Number(p.inputKg || 0), 0);
    const totalOutput = filteredProd.reduce((s, p) => s + Number(p.outputUnits || 0), 0);
    const totalWastage = filteredProd.reduce((s, p) => s + Number(p.wastage || 0), 0);
    const wastageRate = totalOutput + totalWastage > 0
      ? ((totalWastage / (totalOutput + totalWastage)) * 100).toFixed(1)
      : '0.0';
    const valid = filteredProd.filter((p) => Number(p.inputKg) > 0 && Number(p.outputUnits) > 0);
    const avgYield = valid.length
      ? Math.round(valid.reduce((s, p) => s + yieldPercent(p.outputUnits, p.inputKg), 0) / valid.length)
      : 0;
    return { totalInputKg, totalOutput, totalWastage, wastageRate, avgYield };
  }, [filteredProd]);

  const productionByProduct = useMemo(() => {
    const map = {};
    filteredProd.forEach((p) => {
      if (!map[p.product]) map[p.product] = { name: p.product, output: 0, wastage: 0 };
      map[p.product].output += Number(p.outputUnits || 0);
      map[p.product].wastage += Number(p.wastage || 0);
    });
    return Object.values(map).sort((a, b) => b.output - a.output);
  }, [filteredProd]);

  const yieldTrend = useMemo(
    () =>
      [...filteredProd]
        .filter((p) => Number(p.inputKg) > 0 && Number(p.outputUnits) > 0)
        .sort((a, b) => String(a.date).localeCompare(String(b.date)))
        .map((p) => ({
          batch: p.batchNo,
          product: p.product,
          yield: yieldPercent(p.outputUnits, p.inputKg),
        })),
    [filteredProd]
  );

  // ── Inventory & storage analytics ────────────────────
  const stockBreakdown = useMemo(() => [
    { name: 'Raw Materials', value: stats.rawMaterialValue },
    { name: 'Finished Products', value: stats.productStockValue },
    { name: 'Packaging', value: stats.packagingValue },
  ].filter((x) => x.value > 0), [stats]);

  const supplierExposure = useMemo(() => {
    const map = {};
    rawMaterials.forEach((m) => {
      const sup = m.supplier || 'Unassigned';
      map[sup] = (map[sup] || 0) + stockValue(m.stock, m.unitCost);
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [rawMaterials]);

  const storageChartData = useMemo(
    () =>
      storage.map((s) => ({
        name: s.name,
        used: Number(s.used || 0),
        free: Math.max(Number(s.capacity || 0) - Number(s.used || 0), 0),
      })),
    [storage]
  );

  const expiryWatchlist = useMemo(
    () =>
      rawMaterials
        .map((m) => ({ ...m, daysLeft: daysLeft(m.expiry) }))
        .filter((m) => m.daysLeft !== null)
        .sort((a, b) => a.daysLeft - b.daysLeft)
        .slice(0, 6),
    [rawMaterials]
  );

  const reorderPlan = useMemo(() => {
    const unitCostLookup = {};
    rawMaterials.forEach((m) => { unitCostLookup[`raw-${m.id}`] = Number(m.unitCost || 0); });
    products.forEach((p) => { unitCostLookup[`prod-${p.id}`] = Number(p.cost || 0); });
    boxes.forEach((b) => { unitCostLookup[`box-${b.id}`] = Number(b.cost || 0); });

    return lowStockItems.map((item) => {
      const target = stockTarget(item.reorder, config.lowStockBuffer);
      const suggestedQty = Math.max(target - Number(item.qty || 0), Number(item.reorder || 0));
      const estCost = suggestedQty * (unitCostLookup[item.key] || 0);
      return { ...item, target, suggestedQty, estCost };
    });
  }, [lowStockItems, rawMaterials, products, boxes, config.lowStockBuffer]);

  const totalReorderBudget = reorderPlan.reduce((s, i) => s + i.estCost, 0);

  // ── Customer ledger analytics ────────────────────────
  const customerLedger = useMemo(() => {
    const map = {};
    filteredInvoices.forEach((inv) => {
      const name = inv.customer || 'Walk-in';
      const total = invoiceTotal(inv.items, inv.taxPercent).total;
      if (!map[name]) map[name] = { name, invoices: 0, billed: 0, paid: 0, outstanding: 0 };
      map[name].invoices += 1;
      map[name].billed += total;
      if (inv.status === 'Paid') map[name].paid += total;
      else map[name].outstanding += total;
    });
    return Object.values(map)
      .map((c) => ({ ...c, rate: c.billed > 0 ? Math.round((c.paid / c.billed) * 100) : 0 }))
      .sort((a, b) => b.billed - a.billed);
  }, [filteredInvoices]);

  const invoiceStatusData = useMemo(() => {
    const counts = { Paid: 0, Pending: 0, Overdue: 0 };
    filteredInvoices.forEach((i) => { counts[i.status] = (counts[i.status] || 0) + 1; });
    return Object.entries(counts).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }));
  }, [filteredInvoices]);

  // ── Real CSV export per active tab ───────────────────
  const handleExport = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (activeTab === 'production') {
      downloadCsv(
        `creamstock-production-${stamp}.csv`,
        ['Batch', 'Product', 'Date', 'Input (kg)', 'Output (units)', 'Wastage', 'Yield %', 'Status', 'Storage'],
        filteredProd.map((p) => [p.batchNo, p.product, p.date, p.inputKg, p.outputUnits, p.wastage, yieldPercent(p.outputUnits, p.inputKg), p.status, p.storageLocation || ''])
      );
    } else if (activeTab === 'inventory') {
      downloadCsv(
        `creamstock-reorder-plan-${stamp}.csv`,
        ['Item', 'Type', 'Current Qty', 'Reorder Level', 'Suggested Order Qty', 'Est. Cost'],
        reorderPlan.map((i) => [i.name, i.type, i.qty, i.reorder, i.suggestedQty, i.estCost.toFixed(2)])
      );
    } else if (activeTab === 'sales') {
      downloadCsv(
        `creamstock-customer-ledger-${stamp}.csv`,
        ['Customer', 'Invoices', 'Billed', 'Paid', 'Outstanding', 'Collection %'],
        customerLedger.map((c) => [c.name, c.invoices, c.billed.toFixed(2), c.paid.toFixed(2), c.outstanding.toFixed(2), `${c.rate}%`])
      );
    } else {
      downloadCsv(
        `creamstock-profitability-${stamp}.csv`,
        ['Product', 'Units Sold', 'Revenue', 'Est. Cost', 'Gross Profit', 'Margin %'],
        productProfitability.map((r) => [r.name, r.qty, r.revenue.toFixed(2), r.cost.toFixed(2), r.profit.toFixed(2), `${r.margin}%`])
      );
    }
    toast.success(`Exported ${activeTab} report CSV`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Actionable insights across profitability, batch yield, cold-chain inventory, and customer receivables."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Dropdown
              options={RANGE_OPTIONS}
              value={range}
              onChange={setRange}
              className="w-36"
            />
            <Button variant="secondary" onClick={handleExport}>
              <Download size={14} /> Export CSV
            </Button>
          </div>
        }
      />

      {/* Segmented Tab Bar */}
      <div className="glass-surface rounded-xl p-1.5 flex overflow-x-auto gap-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-berry-500 text-white shadow-soft'
                  : 'text-cocoa-600 hover:bg-white/60 hover:text-cocoa-900'
              }`}
            >
              <Icon size={15} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ────────────────── OVERVIEW TAB ────────────────── */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <StatCard label="Total Inventory Value" value={currency(stats.totalInventoryValue, config.currency)} sub="Raw materials + finished SKUs + packaging" icon={Package} tone="berry" />
            <StatCard label="Total Invoiced" value={currency(fin.totalInvoiced, config.currency)} sub={`${filteredInvoices.length} invoice(s) in period`} icon={TrendingUp} tone="sky" delay={0.04} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard label="Est. Gross Profit" value={currency(fin.grossProfit, config.currency)} sub="Revenue minus product cost" icon={Wallet} tone="mint" valueTone="mint" delay={0.08} />
            <StatCard label="Collection Rate" value={`${fin.collectionRate}%`} sub={`${currency(fin.paid, config.currency)} collected`} icon={CheckCircle2} tone={fin.collectionRate >= 70 ? 'mint' : 'mango'} valueTone={fin.collectionRate >= 70 ? 'mint' : 'mango'} delay={0.12} />
            <StatCard label="Low Stock Alerts" value={num(lowStockItems.length)} sub={`Est. reorder ${currency(totalReorderBudget, config.currency)}`} icon={AlertTriangle} tone={lowStockItems.length > 0 ? 'chili' : 'mint'} valueTone={lowStockItems.length > 0 ? 'chili' : 'mint'} delay={0.16} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <Card className="lg:col-span-2">
              <h3 className="font-display text-base font-semibold text-cocoa-900">Revenue vs Cost vs Profit</h3>
              <p className="text-xs text-cocoa-400 mb-4">Product-wise profitability from invoiced orders</p>
              {productProfitability.length === 0 ? (
                <p className="text-sm text-cocoa-400 py-16 text-center">No invoiced orders in this timeframe.</p>
              ) : (
                <div className="h-[270px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={productProfitability.slice(0, 6)} margin={{ top: 4, right: 8, left: -10, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-cream-200)" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-cocoa-400)' }} interval={0} angle={-12} textAnchor="end" height={48} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--color-cocoa-400)' }} tickFormatter={(v) => `${config.currency}${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(v) => currency(v, config.currency)} />
                      <Legend wrapperStyle={{ fontSize: 11 }} formatter={legendFormatter} />
                      <Bar dataKey="revenue" name="Revenue" fill="var(--color-sky-500)" radius={[5, 5, 0, 0]} />
                      <Bar dataKey="cost" name="Est. Cost" fill="var(--color-cream-300)" radius={[5, 5, 0, 0]} />
                      <Bar dataKey="profit" name="Gross Profit" fill="var(--color-mint-500)" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card>
              <h3 className="font-display text-base font-semibold text-cocoa-900">Stock Value Mix</h3>
              <p className="text-xs text-cocoa-400 mb-4">Where working capital sits</p>
              {stockBreakdown.length === 0 ? (
                <p className="text-sm text-cocoa-400 py-16 text-center">No stock recorded yet.</p>
              ) : (
                <div className="h-[270px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={stockBreakdown} dataKey="value" nameKey="name" cx="50%" cy="44%" innerRadius={54} outerRadius={86} paddingAngle={3}>
                        {stockBreakdown.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} formatter={(v) => currency(v, config.currency)} />
                      <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" formatter={legendFormatter} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>

          {/* Receivables health strip */}
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-display text-base font-semibold text-cocoa-900">Cash Collection Health</h3>
                <p className="text-xs text-cocoa-400">Breakdown of invoiced revenue by payment status</p>
              </div>
              <span className="num text-sm font-bold text-mint-600">{fin.collectionRate}% collected</span>
            </div>
            <div className="h-3 rounded-full bg-cream-200 overflow-hidden flex">
              {fin.totalInvoiced > 0 && (
                <>
                  <div className="h-full bg-mint-500 transition-all" style={{ width: `${(fin.paid / fin.totalInvoiced) * 100}%` }} />
                  <div className="h-full bg-mango-500 transition-all" style={{ width: `${(fin.pending / fin.totalInvoiced) * 100}%` }} />
                  <div className="h-full bg-chili-500 transition-all" style={{ width: `${(fin.overdue / fin.totalInvoiced) * 100}%` }} />
                </>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 text-xs">
              <div className="glass-panel rounded-lg p-3 flex items-center justify-between">
                <span className="flex items-center gap-2 text-cocoa-600"><span className="w-2.5 h-2.5 rounded-full bg-mint-500" /> Paid</span>
                <span className="num font-semibold text-cocoa-900">{currency(fin.paid, config.currency)}</span>
              </div>
              <div className="glass-panel rounded-lg p-3 flex items-center justify-between">
                <span className="flex items-center gap-2 text-cocoa-600"><span className="w-2.5 h-2.5 rounded-full bg-mango-500" /> Pending</span>
                <span className="num font-semibold text-cocoa-900">{currency(fin.pending, config.currency)}</span>
              </div>
              <div className="glass-panel rounded-lg p-3 flex items-center justify-between">
                <span className="flex items-center gap-2 text-cocoa-600"><span className="w-2.5 h-2.5 rounded-full bg-chili-500" /> Overdue</span>
                <span className="num font-semibold text-cocoa-900">{currency(fin.overdue, config.currency)}</span>
              </div>
            </div>
          </Card>

          {/* Product profitability table */}
          <Card padding="p-0" className="overflow-hidden">
            <div className="px-5 py-4 border-b border-cream-200/80">
              <h3 className="font-display text-base font-semibold text-cocoa-900">Product Profitability Breakdown</h3>
              <p className="text-xs text-cocoa-400">Sorted by total revenue</p>
            </div>
            {productProfitability.length === 0 ? (
              <p className="text-sm text-cocoa-400 py-10 text-center">No sales data yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-cream-100/75 border-b border-cream-200">
                    <tr>
                      <th className="text-left px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Product</th>
                      <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Units</th>
                      <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Revenue</th>
                      <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Est. Cost</th>
                      <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Profit</th>
                      <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Margin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-200/70">
                    {productProfitability.map((r) => (
                      <tr key={r.name} className="hover:bg-white/60">
                        <td className="px-4 py-3 font-medium text-cocoa-900 whitespace-nowrap">{r.name}</td>
                        <td className="px-4 py-3 text-right num text-cocoa-600">{num(r.qty)}</td>
                        <td className="px-4 py-3 text-right num font-medium text-cocoa-900">{currency(r.revenue, config.currency)}</td>
                        <td className="px-4 py-3 text-right num text-cocoa-600">{currency(r.cost, config.currency)}</td>
                        <td className="px-4 py-3 text-right num font-semibold text-mint-600">{currency(r.profit, config.currency)}</td>
                        <td className="px-4 py-3 text-right">
                          <Pill color={r.margin >= 40 ? 'mint' : r.margin >= 25 ? 'mango' : 'chili'}>
                            <span className="num">{r.margin}%</span>
                          </Pill>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ────────────────── PRODUCTION TAB ────────────────── */}
      {activeTab === 'production' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Output" value={num(prodStats.totalOutput)} sub={`${filteredProd.length} batches`} icon={Factory} tone="berry" />
            <StatCard label="Mix Consumed" value={`${num(prodStats.totalInputKg)} kg`} sub="Total input mix" icon={Package} tone="sky" delay={0.04} />
            <StatCard label="Wastage Rate" value={`${prodStats.wastageRate}%`} sub={`${num(prodStats.totalWastage)} rejected units`} icon={AlertTriangle} tone={Number(prodStats.wastageRate) > 3 ? 'chili' : 'mint'} valueTone={Number(prodStats.wastageRate) > 3 ? 'chili' : 'cocoa'} delay={0.08} />
            <StatCard label="Avg Batch Yield" value={`${prodStats.avgYield}%`} sub="Target: 90%+" icon={Gauge} tone="mint" valueTone="mint" delay={0.12} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <h3 className="font-display text-base font-semibold text-cocoa-900">Output vs Wastage by Product</h3>
              <p className="text-xs text-cocoa-400 mb-4">Compare finished units against rejected units</p>
              {productionByProduct.length === 0 ? (
                <p className="text-sm text-cocoa-400 py-16 text-center">No production batches in this range.</p>
              ) : (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={productionByProduct} margin={{ top: 4, right: 8, left: -12, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-cream-200)" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-cocoa-400)' }} interval={0} angle={-12} textAnchor="end" height={48} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--color-cocoa-400)' }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: 11 }} formatter={legendFormatter} />
                      <Bar dataKey="output" name="Output Units" fill="var(--color-berry-500)" radius={[5, 5, 0, 0]} />
                      <Bar dataKey="wastage" name="Wastage" fill="var(--color-chili-500)" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card>
              <h3 className="font-display text-base font-semibold text-cocoa-900">Batch Yield % Trend</h3>
              <p className="text-xs text-cocoa-400 mb-4">Chronological yield efficiency against 90% target</p>
              {yieldTrend.length === 0 ? (
                <p className="text-sm text-cocoa-400 py-16 text-center">No completed yield samples yet.</p>
              ) : (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={yieldTrend} margin={{ top: 8, right: 16, left: -14, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-cream-200)" />
                      <XAxis dataKey="batch" tick={{ fontSize: 11, fill: 'var(--color-cocoa-400)' }} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--color-cocoa-400)' }} unit="%" />
                      <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}%`, 'Yield']} />
                      <ReferenceLine y={90} stroke="var(--color-mint-500)" strokeDasharray="4 4" label={{ value: '90% Target', fontSize: 10, fill: 'var(--color-mint-600)', position: 'insideTopRight' }} />
                      <Line type="monotone" dataKey="yield" stroke="var(--color-sky-500)" strokeWidth={2.5} dot={{ r: 4, fill: 'var(--color-sky-500)' }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>

          <Card padding="p-0" className="overflow-hidden">
            <div className="px-5 py-4 border-b border-cream-200/80">
              <h3 className="font-display text-base font-semibold text-cocoa-900">Batch Efficiency Ledger</h3>
              <p className="text-xs text-cocoa-400">Input, output, wastage, and yield across batches</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-cream-100/75 border-b border-cream-200">
                  <tr>
                    <th className="text-left px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Batch</th>
                    <th className="text-left px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Product</th>
                    <th className="text-left px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Date</th>
                    <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Input</th>
                    <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Output</th>
                    <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Wastage</th>
                    <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Yield</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200/70">
                  {filteredProd.map((b) => {
                    const y = yieldPercent(b.outputUnits, b.inputKg);
                    return (
                      <tr key={b.id} className="hover:bg-white/60">
                        <td className="px-4 py-3 num font-semibold text-cocoa-900 whitespace-nowrap">{b.batchNo}</td>
                        <td className="px-4 py-3 text-cocoa-700 whitespace-nowrap">{b.product}</td>
                        <td className="px-4 py-3 num text-xs text-cocoa-500 whitespace-nowrap">{date(b.date, config.dateFormat)}</td>
                        <td className="px-4 py-3 text-right num text-cocoa-600">{num(b.inputKg)} kg</td>
                        <td className="px-4 py-3 text-right num font-medium">{num(b.outputUnits)}</td>
                        <td className={`px-4 py-3 text-right num ${b.wastage > 10 ? 'text-chili-600 font-semibold' : 'text-cocoa-600'}`}>{num(b.wastage)}</td>
                        <td className="px-4 py-3 text-right">
                          {b.outputUnits > 0 ? <Pill color={y >= 90 ? 'mint' : y >= 70 ? 'mango' : 'chili'}><span className="num">{y}%</span></Pill> : <span className="text-xs text-cocoa-300">—</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ────────────────── INVENTORY TAB ────────────────── */}
      {activeTab === 'inventory' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Raw Material Value" value={currency(stats.rawMaterialValue, config.currency)} sub={`${rawMaterials.length} items`} icon={Package} tone="berry" />
            <StatCard label="Finished Goods Value" value={currency(stats.productStockValue, config.currency)} sub={`${products.length} SKUs`} icon={Package} tone="plum" delay={0.04} />
            <StatCard label="Storage Utilization" value={`${stats.storageUtilization}%`} sub={`${num(stats.totalStorageUsed)} / ${num(stats.totalStorageCapacity)}`} icon={Snowflake} tone={stats.storageUtilization >= 85 ? 'chili' : 'sky'} delay={0.08} />
            <StatCard label="Est. Reorder Cost" value={currency(totalReorderBudget, config.currency)} sub={`${reorderPlan.length} low items`} icon={AlertTriangle} tone="mango" delay={0.12} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-cocoa-900">Storage Utilization</h3>
                  <p className="text-xs text-cocoa-400">Used vs free capacity across rooms</p>
                </div>
                <Snowflake size={17} className="text-sky-500" />
              </div>
              {storageChartData.length === 0 ? (
                <p className="text-sm text-cocoa-400 py-14 text-center">No storage rooms configured.</p>
              ) : (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={storageChartData} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-cream-200)" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-cocoa-400)' }} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--color-cocoa-400)' }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: 11 }} formatter={legendFormatter} />
                      <Bar dataKey="used" stackId="a" name="Used" fill="var(--color-sky-500)" />
                      <Bar dataKey="free" stackId="a" name="Free" fill="var(--color-sky-100)" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-cocoa-900">Supplier Stock Exposure</h3>
                  <p className="text-xs text-cocoa-400">Current raw material value by vendor</p>
                </div>
                <Truck size={17} className="text-berry-500" />
              </div>
              {supplierExposure.length === 0 ? (
                <p className="text-sm text-cocoa-400 py-14 text-center">No supplier data yet.</p>
              ) : (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={supplierExposure} layout="vertical" margin={{ top: 4, right: 16, left: 6, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-cream-200)" />
                      <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--color-cocoa-400)' }} tickFormatter={(v) => `${config.currency}${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                      <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-cocoa-600)' }} width={115} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(v) => currency(v, config.currency)} />
                      <Bar dataKey="value" fill="var(--color-berry-500)" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <Card className="lg:col-span-2 overflow-hidden" padding="p-0">
              <div className="px-5 py-4 border-b border-cream-200/80 flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-semibold text-cocoa-900">Reorder Plan</h3>
                  <p className="text-xs text-cocoa-400">Estimated quantities &amp; cost to restore target buffer ({config.lowStockBuffer}×)</p>
                </div>
                <span className="num text-xs font-semibold text-berry-600">{currency(totalReorderBudget, config.currency)}</span>
              </div>
              {reorderPlan.length === 0 ? (
                <p className="text-sm text-mint-600 py-10 text-center font-medium">Nothing needs reordering right now.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-cream-100/75 border-b border-cream-200">
                      <tr>
                        <th className="text-left px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Item</th>
                        <th className="text-left px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Type</th>
                        <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Stock</th>
                        <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Order Qty</th>
                        <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Est. Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cream-200/70">
                      {reorderPlan.map((item) => (
                        <tr key={item.key} className="hover:bg-white/60">
                          <td className="px-4 py-3 font-medium text-cocoa-900">
                            <Link to={item.route} className="hover:text-berry-600 hover:underline">{item.name}</Link>
                          </td>
                          <td className="px-4 py-3 text-xs text-cocoa-500">{item.type}</td>
                          <td className="px-4 py-3 text-right num text-xs">
                            <Pill color={item.status === 'out' ? 'chili' : 'mango'}>{num(item.qty)} {item.unit}</Pill>
                          </td>
                          <td className="px-4 py-3 text-right num font-medium text-cocoa-900">+{num(item.suggestedQty)} {item.unit}</td>
                          <td className="px-4 py-3 text-right num font-semibold text-cocoa-900">{currency(item.estCost, config.currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-cocoa-900">Expiry Watchlist</h3>
                  <p className="text-xs text-cocoa-400">Soonest-expiring raw materials</p>
                </div>
                <Clock size={17} className="text-mango-600" />
              </div>
              {expiryWatchlist.length === 0 ? (
                <p className="text-sm text-cocoa-400 py-8 text-center">No expiry dates recorded.</p>
              ) : (
                <ul className="space-y-2">
                  {expiryWatchlist.map((m) => (
                    <li key={m.id}>
                      <Link to="/raw-materials" className="flex items-center justify-between gap-2 p-2.5 rounded-lg glass-panel hover:bg-white/80 transition-colors">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-cocoa-900 truncate">{m.name}</p>
                          <p className="text-[11px] text-cocoa-400 num">{date(m.expiry, config.dateFormat)}</p>
                        </div>
                        <Pill color={m.daysLeft <= 7 ? 'chili' : m.daysLeft <= 21 ? 'mango' : 'mint'}>
                          {m.daysLeft <= 0 ? 'Expired' : `${m.daysLeft}d`}
                        </Pill>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* ────────────────── SALES & BILLING TAB ────────────────── */}
      {activeTab === 'sales' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Orders in Period" value={num(filteredSales.length)} sub={`${stats.pendingOrdersCount} pending`} icon={TrendingUp} tone="berry" />
            <StatCard label="Paid Revenue" value={currency(fin.paid, config.currency)} sub={`${fin.collectionRate}% collected`} icon={CheckCircle2} tone="mint" valueTone="mint" delay={0.04} />
            <StatCard label="Outstanding" value={currency(fin.pending + fin.overdue, config.currency)} sub={`${currency(fin.overdue, config.currency)} overdue`} icon={AlertTriangle} tone="chili" valueTone={fin.pending + fin.overdue > 0 ? 'chili' : 'cocoa'} delay={0.08} />
            <StatCard label="Avg Order Value" value={currency(fin.avgOrderVal, config.currency)} sub="Incl. GST" icon={Receipt} tone="sky" delay={0.12} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <h3 className="font-display text-base font-semibold text-cocoa-900">Revenue by Customer</h3>
              <p className="text-xs text-cocoa-400 mb-4">Share of total billed amount</p>
              {customerLedger.length === 0 ? (
                <p className="text-sm text-cocoa-400 py-14 text-center">No invoices in this period.</p>
              ) : (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={customerLedger} dataKey="billed" nameKey="name" cx="50%" cy="44%" innerRadius={54} outerRadius={86} paddingAngle={3}>
                        {customerLedger.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} formatter={(v) => currency(v, config.currency)} />
                      <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" formatter={legendFormatter} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card>
              <h3 className="font-display text-base font-semibold text-cocoa-900">Invoice Status Distribution</h3>
              <p className="text-xs text-cocoa-400 mb-4">Paid vs Pending vs Overdue count</p>
              {invoiceStatusData.length === 0 ? (
                <p className="text-sm text-cocoa-400 py-14 text-center">No invoices yet.</p>
              ) : (
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={invoiceStatusData} dataKey="value" nameKey="name" cx="50%" cy="44%" innerRadius={54} outerRadius={86} paddingAngle={3}>
                        {invoiceStatusData.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={entry.name === 'Paid' ? 'var(--color-mint-500)' : entry.name === 'Pending' ? 'var(--color-mango-500)' : 'var(--color-chili-500)'}
                          />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" formatter={legendFormatter} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>

          <Card padding="p-0" className="overflow-hidden">
            <div className="px-5 py-4 border-b border-cream-200/80">
              <h3 className="font-display text-base font-semibold text-cocoa-900">Customer Receivables Ledger</h3>
              <p className="text-xs text-cocoa-400">Payment progress by buyer</p>
            </div>
            {customerLedger.length === 0 ? (
              <p className="text-sm text-cocoa-400 py-10 text-center">No customer invoices yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-cream-100/75 border-b border-cream-200">
                    <tr>
                      <th className="text-left px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Customer</th>
                      <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Invoices</th>
                      <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Billed</th>
                      <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Paid</th>
                      <th className="text-right px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600">Outstanding</th>
                      <th className="text-left px-4 py-2.5 text-[11px] uppercase tracking-wider text-cocoa-600 min-w-[140px]">Collection</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-200/70">
                    {customerLedger.map((c) => (
                      <tr key={c.name} className="hover:bg-white/60">
                        <td className="px-4 py-3 font-medium text-cocoa-900 whitespace-nowrap">
                          <Link to="/billing" className="hover:text-berry-600 hover:underline">{c.name}</Link>
                        </td>
                        <td className="px-4 py-3 text-right num text-cocoa-600">{c.invoices}</td>
                        <td className="px-4 py-3 text-right num font-medium text-cocoa-900">{currency(c.billed, config.currency)}</td>
                        <td className="px-4 py-3 text-right num text-mint-600">{currency(c.paid, config.currency)}</td>
                        <td className={`px-4 py-3 text-right num font-semibold ${c.outstanding > 0 ? 'text-chili-600' : 'text-cocoa-400'}`}>
                          {currency(c.outstanding, config.currency)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-full bg-cream-200 overflow-hidden">
                              <div className="h-full rounded-full bg-mint-500" style={{ width: `${c.rate}%` }} />
                            </div>
                            <span className="num text-[11px] text-cocoa-600 w-9 text-right">{c.rate}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
