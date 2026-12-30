import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Package, Truck, Snowflake, Factory,
  ShoppingBag, Boxes, TrendingUp, Receipt, BarChart3, Settings, X,
} from 'lucide-react';
import { useFactory } from '../../contexts/FactoryContext';
import { useSettings } from '../../contexts/SettingsContext';
import { stockStatus } from '../../lib/calc';

export default function Sidebar({ open, onClose }) {
  const { rawMaterials, products, boxes, production, sales, invoices, storage, dataMode } = useFactory();
  const { config } = useSettings();

  const rawLow = rawMaterials.filter((m) => stockStatus(m.stock, m.reorder) !== 'ok').length;
  const prodLow = products.filter((p) => stockStatus(p.stock, p.reorder) !== 'ok').length;
  const boxLow = boxes.filter((b) => stockStatus(b.stock, b.reorder) !== 'ok').length;
  const activeBatches = production.filter((b) => b.status === 'In Progress').length;
  const pendingOrders = sales.filter((s) => s.status === 'Pending').length;
  const unpaidInvoices = invoices.filter((i) => i.status !== 'Paid').length;
  const nearFullStorage = storage.filter((s) => s.capacity > 0 && s.used >= s.capacity * 0.9).length;

  const navGroups = [
    {
      section: 'Overview',
      items: [
        { to: '/', label: 'Dashboard', icon: LayoutDashboard },
      ],
    },
    {
      section: 'Inventory',
      items: [
        { to: '/raw-materials', label: 'Raw Materials', icon: Package, badge: rawLow, tone: 'chili' },
        { to: '/suppliers', label: 'Suppliers', icon: Truck },
        { to: '/storage', label: 'Storage', icon: Snowflake, badge: nearFullStorage, tone: 'mango' },
      ],
    },
    {
      section: 'Production',
      items: [
        { to: '/production', label: 'Production', icon: Factory, badge: activeBatches, tone: 'mango' },
        { to: '/products', label: 'Products', icon: ShoppingBag, badge: prodLow, tone: 'chili' },
        { to: '/boxes', label: 'Boxes & Packs', icon: Boxes, badge: boxLow, tone: 'chili' },
      ],
    },
    {
      section: 'Commerce',
      items: [
        { to: '/sales', label: 'Sales', icon: TrendingUp, badge: pendingOrders, tone: 'sky' },
        { to: '/billing', label: 'Billing', icon: Receipt, badge: unpaidInvoices, tone: 'berry' },
      ],
    },
    {
      section: 'Insights',
      items: [
        { to: '/reports', label: 'Reports', icon: BarChart3 },
        { to: '/settings', label: 'Settings', icon: Settings },
      ],
    },
  ];

  const badgeTone = (tone, isActive) => {
    if (isActive) return 'bg-white/20 text-white';
    switch (tone) {
      case 'chili': return 'bg-chili-100 text-chili-600';
      case 'mango': return 'bg-mango-100 text-mango-600';
      case 'sky': return 'bg-sky-100 text-sky-600';
      default: return 'bg-berry-100 text-berry-600';
    }
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 bg-cocoa-900/30 backdrop-blur-xs z-40 lg:hidden"
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 shrink-0
          glass-surface-strong lg:glass-surface border-r border-cream-200/80
          flex flex-col transform transition-transform duration-200 ease-out print:hidden
          ${open ? 'translate-x-0 shadow-float lg:shadow-none' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="px-5 h-16 border-b border-cream-200/70 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-berry-500 text-white flex items-center justify-center shadow-soft shrink-0">
              <Snowflake size={18} />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base font-bold text-cocoa-900 leading-none truncate">
                Cream<span className="text-berry-500">Stock</span>
              </h1>
              <p className="text-[10px] uppercase tracking-widest text-cocoa-400 mt-1 truncate">
                {config.company?.name?.split(' ')[0] || 'Factory'} Ops
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden w-8 h-8 rounded-lg hover:bg-cream-100 text-cocoa-600 flex items-center justify-center transition-colors"
            aria-label="Close menu"
          >
            <X size={15} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary navigation">
          {navGroups.map((group) => (
            <div key={group.section}>
              <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-cocoa-400">
                {group.section}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        onClick={onClose}
                        className={({ isActive }) =>
                          `relative flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                            isActive
                              ? 'text-white font-medium'
                              : 'text-cocoa-600 hover:bg-white/60 hover:text-cocoa-900'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <motion.div
                                layoutId="sidebar-active"
                                className="absolute inset-0 bg-berry-500 rounded-lg shadow-soft"
                                transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                              />
                            )}
                            <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                              <Icon size={16} className="shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </span>
                            {item.badge > 0 && (
                              <span
                                className={`relative z-10 min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-semibold num flex items-center justify-center ${badgeTone(item.tone, isActive)}`}
                              >
                                {item.badge}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="px-4 py-3 border-t border-cream-200/70 flex items-center justify-between text-[11px]">
          <span className="text-cocoa-400 font-medium">CreamStock</span>
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-medium ${
              dataMode === 'live'
                ? 'bg-mint-100 text-mint-600'
                : 'bg-mango-100 text-mango-600'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${dataMode === 'live' ? 'bg-mint-500' : 'bg-mango-500'}`} />
            {dataMode === 'live' ? 'Live' : 'Demo'}
          </span>
        </div>
      </aside>
    </>
  );
}
