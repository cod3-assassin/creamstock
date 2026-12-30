import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const TONES = {
  berry: 'bg-berry-100 text-berry-600',
  mint: 'bg-mint-100 text-mint-600',
  mango: 'bg-mango-100 text-mango-600',
  chili: 'bg-chili-100 text-chili-600',
  sky: 'bg-sky-100 text-sky-600',
  plum: 'bg-plum-100 text-plum-600',
  cocoa: 'bg-cream-100 text-cocoa-700',
};

const VALUE_COLORS = {
  berry: 'text-berry-600',
  mint: 'text-mint-600',
  mango: 'text-mango-600',
  chili: 'text-chili-600',
  sky: 'text-sky-600',
  plum: 'text-plum-600',
  cocoa: 'text-cocoa-900',
};

export default function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  tone = 'cocoa',
  valueTone = 'cocoa',
  to,
  delay = 0,
}) {
  const inner = (
    <div className="h-full glass-surface glass-hover rounded-xl p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cocoa-400 truncate">
            {label}
          </p>
          <p className={`font-display text-2xl sm:text-[26px] font-bold mt-1.5 num leading-tight truncate ${VALUE_COLORS[valueTone] || VALUE_COLORS.cocoa}`}>
            {value}
          </p>
          {sub && (
            <p className="text-xs text-cocoa-400 mt-1 truncate">{sub}</p>
          )}
        </div>
        {Icon && (
          <div className={`w-9 h-9 rounded-lg shrink-0 flex items-center justify-center ${TONES[tone] || TONES.cocoa}`}>
            <Icon size={17} />
          </div>
        )}
      </div>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay }}
      className="h-full"
    >
      {to ? (
        <Link to={to} className="block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry-500/40 rounded-xl">
          {inner}
        </Link>
      ) : (
        inner
      )}
    </motion.div>
  );
}
