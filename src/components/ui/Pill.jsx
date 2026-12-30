export default function Pill({ children, color = 'neutral', className = '' }) {
  const colors = {
    neutral: 'bg-cream-200/80 text-cocoa-600',
    berry: 'bg-berry-100 text-berry-600',
    plum: 'bg-plum-100 text-plum-600',
    mint: 'bg-mint-100 text-mint-600',
    mango: 'bg-mango-100 text-mango-600',
    chili: 'bg-chili-100 text-chili-600',
    sky: 'bg-sky-100 text-sky-600',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${colors[color] || colors.neutral} ${className}`}
    >
      {children}
    </span>
  );
}
