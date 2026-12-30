export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  className = '',
  ...props
}) {
  const variants = {
    primary: 'bg-berry-500 text-white hover:bg-berry-600 shadow-soft',
    secondary: 'glass-panel text-cocoa-900 hover:bg-white/85',
    ghost: 'text-cocoa-600 hover:bg-cream-100/80',
    danger: 'bg-chili-500 text-white hover:bg-chili-600 shadow-soft',
    outline: 'border border-berry-500/60 text-berry-600 bg-white/55 hover:bg-berry-50',
    mint: 'bg-mint-500 text-white hover:bg-mint-600 shadow-soft',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2 text-sm rounded-lg',
    lg: 'px-5 py-2.5 text-base rounded-xl',
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry-500/40 cursor-pointer ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {icon && <span className="text-base leading-none">{icon}</span>}
      {children}
    </button>
  );
}
