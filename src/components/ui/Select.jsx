import { ChevronDown } from 'lucide-react';

export default function Select({ label, icon: Icon, error, hint, children, className = '', ...props }) {
  return (
    <div className={className}>
      {label && (
        <label className="flex items-center gap-1.5 text-xs font-medium text-cocoa-600 mb-1.5">
          {Icon && <Icon size={13} className="text-berry-500 shrink-0" />}
          <span>{label}</span>
        </label>
      )}
      <div className="relative">
        <select
          style={{ appearance: 'none', WebkitAppearance: 'none', MozAppearance: 'none' }}
          className={`w-full appearance-none bg-none pl-3 pr-9 py-2 rounded-lg bg-white/90 border text-sm text-cocoa-900 outline-none transition-all focus:border-berry-500 focus:ring-2 focus:ring-berry-100 cursor-pointer ${
            error ? 'border-chili-500 focus:ring-chili-100' : 'border-cream-300 hover:border-cream-400'
          }`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          size={15}
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-cocoa-400"
        />
      </div>
      {error && <p className="mt-1 text-xs text-chili-500">{error}</p>}
      {hint && !error && <p className="mt-1 text-[11px] text-cocoa-400">{hint}</p>}
    </div>
  );
}
