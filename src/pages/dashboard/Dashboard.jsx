import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Package, ShoppingBag, Factory, Receipt, ArrowRight, Truck,
  Snowflake, TrendingUp, AlertTriangle, Activity, Clock,
} from 'lucide-react';
import PageHeader from '../../components/layout/PageHeader';
import Pill from '../../components/ui/Pill';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import StatCard from '../../components/ui/StatCard';
import { useFactory } from '../../contexts/FactoryContext';
import { useSettings } from '../../contexts/SettingsContext';
import { currency, num, date } from '../../lib/format';

const STATUS_COLOR = { Draft: 'neutral', 'In Progress': 'mango', Completed: 'mint' };

const ACTIVITY_DOT = {
  production: 'bg-mango-500',
  sale: 'bg-sky-500',
  billing: 'bg-mint-500',
  inventory: 'bg-berry-500',
  supplier: 'bg-plum-500',
  storage: 'bg-sky-500',
  product: 'bg-berry-500',
  packaging: 'bg-mango-500',
};

export default function Dashboard() {
  const {
    suppliers, rawMaterials, production, products, storage, sales, invoices,
    lowStockItems, expiringMaterials, activity, stats,
  } = useFactory();
  const { config } = useSettings();

  const flowSteps = [
    { label: 'Suppliers', value: `${suppliers.length}`, sub: 'vendors', icon: Truck, to: '/suppliers', tone: 'bg-mint-100 text-mint-600' },
    { label: 'Raw Stock', value: `${rawMaterials.length}`, sub: currency(stats.rawMaterialValue, config.currency), icon: Package, to: '/raw-materials', tone: 'bg-berry-100 text-berry-600' },
    { label: 'Production', value: `${stats.completedBatchesCount}/${production.length}`, sub: `${stats.avgYield}% yield`, icon: Factory, to: '/production', tone: 'bg-mango-100 text-mango-600' },
    { label: 'Storage', value: `${stats.storageUtilization}%`, sub: `${storage.length} rooms`, icon: Snowflake, to: '/storage', tone: 'bg-sky-100 text-sky-600' },
    { label: 'Sales', value: `${sales.length}`, sub: `${stats.pendingOrdersCount} pending`, icon: TrendingUp, to: '/sales', tone: 'bg-plum-100 text-plum-600' },
    { label: 'Billing', value: `${invoices.length}`, sub: currency(stats.paidRevenue, config.currency), icon: Receipt, to: '/billing', tone: 'bg-mint-100 text-mint-600' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Factory Overview"
        subtitle={`Live snapshot for ${config.company?.name || 'CreamStock'} — every action updates across all modules.`}
        actions={
          <>
            <Link to="/production">
              <Button variant="secondary"><Factory size={14} /> Log Batch</Button>
            </Link>
            <Link to="/sales">
              <Button><TrendingUp size={14} /> New Sale</Button>
            </Link>
          </>
        }
      />

      {/* Connected Factory Flow Pipeline */}
      <Card padding="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-cocoa-600">
            Operations Flow
          </p>
          <span className="text-[11px] text-mint-600 font-medium inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-mint-50 border border-mint-500/15">
            <span className="w-1.5 h-1.5 rounded-full bg-mint-500" />
            Synced
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {flowSteps.map((step, i) => {
            const Icon = step.icon;
            return (
              <Link
                key={step.label}
                to={step.to}
                className="group relative flex flex-col justify-between p-3 rounded-xl glass-panel hover:bg-white/85 hover:border-berry-500/35 transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${step.tone}`}>
                    <Icon size={14} />
                  </span>
                  {i < flowSteps.length - 1 && (
                    <ArrowRight size={12} className="hidden lg:block text-cocoa-300 group-hover:text-berry-500 transition-colors" />
                  )}
                </div>
                <div className="mt-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-cocoa-400">{step.label}</p>
                  <p className="font-display text-lg font-bold text-cocoa-900 num leading-tight">{step.value}</p>
                  <p className="text-[11px] text-cocoa-400 truncate mt-0.5">{step.sub}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </Card>

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Inventory Value"
          value={currency(stats.totalInventoryValue, config.currency)}
          sub={`Raw + ${products.length} SKUs + Boxes`}
          icon={Package}
          tone="berry"
          to="/reports"
          delay={0}
        />
        <StatCard
          label="Production Output"
          value={`${num(stats.totalProducedUnits)}`}
          sub={`${production.length} batches · ${stats.avgYield}% avg yield`}
          icon={Factory}
          tone="mango"
          to="/production"
          delay={0.05}
        />
        <StatCard
          label="Paid Revenue"
          value={currency(stats.paidRevenue, config.currency)}
          sub={`Est. profit ${currency(stats.estimatedGrossProfit, config.currency)}`}
          icon={ShoppingBag}
          tone="mint"
          valueTone="mint"
          to="/reports"
          delay={0.1}
        />
        <StatCard
          label="Outstanding Invoices"
          value={currency(stats.outstandingRevenue, config.currency)}
          sub={`${stats.pendingInvoicesCount} unpaid invoice${stats.pendingInvoicesCount !== 1 ? 's' : ''}`}
          icon={Receipt}
          tone="sky"
          valueTone={stats.outstandingRevenue > 0 ? 'chili' : 'cocoa'}
          to="/billing"
          delay={0.15}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recent Production */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-cocoa-900">Recent Production</h3>
              <p className="text-xs text-cocoa-400">Latest batch runs synced to stock & storage</p>
            </div>
            <Link to="/production" className="text-xs text-berry-600 font-medium hover:underline inline-flex items-center gap-1 shrink-0">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          {production.length === 0 ? (
            <p className="text-sm text-cocoa-400 py-8 text-center">No batches logged yet.</p>
          ) : (
            <div className="divide-y divide-cream-200/70">
              {production.slice(0, 5).map((p) => (
                <div key={p.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-cocoa-900 truncate">{p.product}</p>
                    <p className="text-xs text-cocoa-400 num">
                      {p.batchNo} · {date(p.date, config.dateFormat)}
                      {p.storageLocation ? ` · ${p.storageLocation}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs sm:text-sm num font-medium text-cocoa-900">{num(p.outputUnits)} units</span>
                    <Pill color={STATUS_COLOR[p.status] || 'neutral'}>{p.status}</Pill>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Low Stock & Expiry Alerts */}
        <Card>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-cocoa-900">Stock Alerts</h3>
              <p className="text-xs text-cocoa-400">
                {lowStockItems.length} low · {expiringMaterials.length} expiring soon
              </p>
            </div>
            <AlertTriangle size={18} className={lowStockItems.length > 0 ? 'text-chili-500' : 'text-mint-500'} />
          </div>

          {lowStockItems.length === 0 && expiringMaterials.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-mint-600">All stocked up</p>
              <p className="text-xs text-cocoa-400 mt-1">Nothing needs reordering right now.</p>
            </div>
          ) : (
            <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {lowStockItems.slice(0, 6).map((item) => (
                <li key={item.key}>
                  <Link
                    to={item.route}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg glass-panel hover:bg-white/85 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-cocoa-900 truncate">{item.name}</p>
                      <p className="text-[11px] text-cocoa-400">{item.type}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] num text-cocoa-600">{num(item.qty)} {item.unit}</span>
                      <Pill color={item.status === 'out' ? 'chili' : 'mango'}>
                        {item.status === 'out' ? 'Out' : 'Low'}
                      </Pill>
                    </div>
                  </Link>
                </li>
              ))}
              {expiringMaterials.slice(0, 2).map((m) => (
                <li key={`exp-${m.id}`}>
                  <Link
                    to="/raw-materials"
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-mango-50/70 hover:bg-mango-100/60 border border-mango-500/15 transition-colors"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <Clock size={13} className="text-mango-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-cocoa-900 truncate">{m.name}</p>
                        <p className="text-[11px] text-mango-600">
                          {m.daysLeft <= 0 ? 'Expired' : `Expires in ${m.daysLeft}d`}
                        </p>
                      </div>
                    </div>
                    <Pill color={m.daysLeft <= 7 ? 'chili' : 'mango'}>Expiry</Pill>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Bottom Row: Storage Utilization + Live Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-cocoa-900">Cold Storage Capacity</h3>
              <p className="text-xs text-cocoa-400">
                {num(stats.totalStorageUsed)} / {num(stats.totalStorageCapacity)} units used ({stats.storageUtilization}%)
              </p>
            </div>
            <Link to="/storage" className="text-xs text-berry-600 font-medium hover:underline inline-flex items-center gap-1 shrink-0">
              Manage <ArrowRight size={12} />
            </Link>
          </div>
          {storage.length === 0 ? (
            <p className="text-sm text-cocoa-400 py-6 text-center">No storage rooms configured.</p>
          ) : (
            <div className="space-y-3">
              {storage.map((room) => {
                const pct = room.capacity > 0 ? Math.round((room.used / room.capacity) * 100) : 0;
                const barColor = pct >= 90 ? 'bg-chili-500' : pct >= 70 ? 'bg-mango-500' : 'bg-mint-500';
                return (
                  <div key={room.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-medium text-cocoa-900 truncate">
                        {room.name} <span className="text-cocoa-400 font-normal num">({room.temp}°C)</span>
                      </span>
                      <span className="num text-cocoa-600 shrink-0">{num(room.used)} / {num(room.capacity)} · {pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-cream-200 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(pct, 100)}%` }}
                        transition={{ duration: 0.4 }}
                        className={`h-full rounded-full ${barColor}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-cocoa-900">Live Activity Feed</h3>
              <p className="text-xs text-cocoa-400">Cross-module events across the factory</p>
            </div>
            <Activity size={17} className="text-berry-500" />
          </div>
          {activity.length === 0 ? (
            <p className="text-sm text-cocoa-400 py-6 text-center">Actions you take will appear here.</p>
          ) : (
            <ul className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {activity.slice(0, 7).map((ev) => (
                <li key={ev.id} className="flex items-start gap-3">
                  <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${ACTIVITY_DOT[ev.type] || 'bg-cocoa-400'}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-cocoa-900">{ev.title}</p>
                    {ev.detail && <p className="text-[11px] text-cocoa-500 truncate">{ev.detail}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
