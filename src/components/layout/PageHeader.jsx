export default function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
      <div className="min-w-0">
        <h1 className="font-display text-2xl md:text-[28px] font-bold text-cocoa-900 leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-cocoa-400 mt-1">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      )}
    </div>
  );
}
