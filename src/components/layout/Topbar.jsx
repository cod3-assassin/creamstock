import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Menu, Bell, AlertTriangle, Clock, CheckCircle2, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useFactory } from '../../contexts/FactoryContext';
import Pill from '../ui/Pill';

export default function Topbar({ title = 'Dashboard', onMenuClick }) {
  const { lowStockItems, expiringMaterials, stats } = useFactory();
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [coords, setCoords] = useState(null);
  const bellRef = useRef(null);
  const panelRef = useRef(null);

  const totalAlerts = lowStockItems.length + expiringMaterials.length + stats.nearFullLocations;

  const updateCoords = () => {
    const el = bellRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 16);
    let left = rect.right - width;
    if (left < 8) left = 8;
    setCoords({ top: rect.bottom + 8, left, width });
  };

  useEffect(() => {
    if (!alertsOpen) return;
    const onOutside = (e) => {
      if (bellRef.current?.contains(e.target) || panelRef.current?.contains(e.target)) return;
      setAlertsOpen(false);
    };
    const onResize = () => updateCoords();
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('resize', onResize);
    };
  }, [alertsOpen]);

  const toggleAlerts = () => {
    if (!alertsOpen) updateCoords();
    setAlertsOpen((o) => !o);
  };

  return (
    <header className="h-16 glass-surface border-b border-cream-200/70 flex items-center justify-between gap-3 px-4 md:px-6 lg:px-8 sticky top-0 z-30 print:hidden">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden w-9 h-9 rounded-lg glass-panel flex items-center justify-center text-cocoa-700 hover:bg-white/80 transition-colors shrink-0"
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>
        <h2 className="font-display text-lg md:text-xl font-bold text-cocoa-900 truncate leading-tight">
          {title}
        </h2>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <Link
          to="/reports"
          className={`hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${
            totalAlerts > 0
              ? 'bg-mango-50/90 border-mango-500/20 text-mango-600 hover:bg-mango-100'
              : 'bg-mint-50/90 border-mint-500/20 text-mint-600 hover:bg-mint-100'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              totalAlerts > 0 ? 'bg-mango-500' : 'bg-mint-500'
            }`}
          />
          {totalAlerts > 0 ? `${totalAlerts} Action${totalAlerts > 1 ? 's' : ''}` : 'All Systems Healthy'}
        </Link>

        <button
          ref={bellRef}
          type="button"
          onClick={toggleAlerts}
          className="relative w-9 h-9 rounded-lg glass-panel flex items-center justify-center text-cocoa-700 hover:bg-white/85 transition-colors cursor-pointer"
          aria-label="Factory alerts"
        >
          <Bell size={16} />
          {totalAlerts > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-chili-500 text-white text-[10px] font-bold num flex items-center justify-center shadow-sm">
              {totalAlerts > 9 ? '9+' : totalAlerts}
            </span>
          )}
        </button>

        {typeof document !== 'undefined' && createPortal(
          <AnimatePresence>
            {alertsOpen && coords && (
              <motion.div
                ref={panelRef}
                initial={{ opacity: 0, y: -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.14 }}
                style={{ position: 'fixed', top: coords.top, left: coords.left, width: coords.width, zIndex: 9999 }}
                className="glass-dropdown rounded-xl overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-cream-200/80 bg-cream-50/70 flex items-center justify-between">
                  <span className="font-display text-sm font-semibold text-cocoa-900">Factory Alerts</span>
                  <Pill color={totalAlerts > 0 ? 'mango' : 'mint'}>{totalAlerts} active</Pill>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-cream-100">
                  {totalAlerts === 0 && (
                    <div className="px-4 py-8 text-center">
                      <CheckCircle2 size={28} className="mx-auto text-mint-500 mb-2" />
                      <p className="text-sm font-medium text-cocoa-900">Everything looks great</p>
                      <p className="text-xs text-cocoa-400 mt-0.5">No low stock or expiry alerts.</p>
                    </div>
                  )}

                  {lowStockItems.slice(0, 5).map((item) => (
                    <Link
                      key={item.key}
                      to={item.route}
                      onClick={() => setAlertsOpen(false)}
                      className="flex items-start gap-3 px-4 py-3 hover:bg-cream-50 transition-colors"
                    >
                      <AlertTriangle size={15} className={`mt-0.5 shrink-0 ${item.status === 'out' ? 'text-chili-500' : 'text-mango-500'}`} />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-cocoa-900 truncate">{item.name}</p>
                        <p className="text-[11px] text-cocoa-400">{item.type} · {item.qty} {item.unit} left</p>
                      </div>
                      <Pill color={item.status === 'out' ? 'chili' : 'mango'}>
                        {item.status === 'out' ? 'Out' : 'Low'}
                      </Pill>
                    </Link>
                  ))}

                  {expiringMaterials.slice(0, 3).map((m) => (
                    <Link
                      key={`exp-${m.id}`}
                      to="/raw-materials"
                      onClick={() => setAlertsOpen(false)}
                      className="flex items-start gap-3 px-4 py-3 hover:bg-cream-50 transition-colors"
                    >
                      <Clock size={15} className="mt-0.5 shrink-0 text-plum-500" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-cocoa-900 truncate">{m.name}</p>
                        <p className="text-[11px] text-cocoa-400">
                          {m.daysLeft <= 0 ? 'Expired' : `Expires in ${m.daysLeft}d`}
                        </p>
                      </div>
                      <Pill color={m.daysLeft <= 7 ? 'chili' : 'mango'}>Expiry</Pill>
                    </Link>
                  ))}
                </div>
                <Link
                  to="/reports"
                  onClick={() => setAlertsOpen(false)}
                  className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-cream-50/70 border-t border-cream-200/80 text-xs font-medium text-berry-600 hover:bg-berry-50 transition-colors"
                >
                  Open full reports <ArrowRight size={12} />
                </Link>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

        <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-cream-200">
          <div className="w-8 h-8 rounded-lg bg-berry-500 text-white flex items-center justify-center text-[11px] font-semibold shadow-soft shrink-0">
            AD
          </div>
          <div className="hidden md:block">
            <p className="text-xs font-semibold text-cocoa-900 leading-tight">Admin</p>
            <p className="text-[11px] text-cocoa-400 leading-tight">Operations Lead</p>
          </div>
        </div>
      </div>
    </header>
  );
}
