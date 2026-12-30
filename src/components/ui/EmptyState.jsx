export default function EmptyState({ icon, title, message, action }) {
  return (
    <div className="glass-surface border-dashed border-cream-300 rounded-xl p-10 text-center">
      {icon && (
        <div className="w-12 h-12 rounded-xl bg-cream-100 text-cocoa-400 mx-auto mb-3 flex items-center justify-center">
          {icon}
        </div>
      )}
      <h3 className="font-display text-lg font-semibold text-cocoa-900">{title}</h3>
      {message && <p className="text-sm text-cocoa-400 mt-1 max-w-md mx-auto">{message}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
