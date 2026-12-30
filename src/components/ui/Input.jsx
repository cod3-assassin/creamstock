export default function Input({ label, icon: Icon, error, hint, className = '', ...props }) {
  return (
    <div className={className}>
      {label && (
        <label className="flex items-center gap-1.5 text-xs font-medium text-cocoa-600 mb-1.5">
          {Icon && <Icon size={13} className="text-berry-500 shrink-0" />}
          <span>{label}</span>
        </label>
      )}
      <input
        className={`w-full px-3 py-2 rounded-lg glass-panel text-sm text-cocoa-900 placeholder-cocoa-300 outline-none transition-all focus:bg-white/95 focus:border-berry-500 focus:ring-2 focus:ring-berry-100 ${
          error ? 'border-chili-500 focus:ring-chili-100' : 'border-cream-200 hover:border-cream-300 hover:bg-white/75'
        }`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-chili-500">{error}</p>}
      {hint && !error && <p className="mt-1 text-[11px] text-cocoa-400">{hint}</p>}
    </div>
  );
}
