import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, AlertTriangle, RotateCcw, Info, X } from 'lucide-react';
import Button from './Button';

const TONE_MAP = {
  danger: {
    ring: 'bg-chili-50 border-chili-500/20',
    iconBg: 'bg-chili-100 text-chili-600',
    icon: Trash2,
    btnVariant: 'danger',
    noteBox: 'bg-chili-50 border-chili-500/20 text-chili-600',
  },
  warning: {
    ring: 'bg-mango-50 border-mango-500/25',
    iconBg: 'bg-mango-100 text-mango-600',
    icon: AlertTriangle,
    btnVariant: 'danger',
    noteBox: 'bg-mango-50 border-mango-500/25 text-mango-600',
  },
  reset: {
    ring: 'bg-mango-50 border-mango-500/25',
    iconBg: 'bg-mango-100 text-mango-600',
    icon: RotateCcw,
    btnVariant: 'danger',
    noteBox: 'bg-mango-50 border-mango-500/25 text-mango-600',
  },
  info: {
    ring: 'bg-sky-50 border-sky-500/20',
    iconBg: 'bg-sky-100 text-sky-600',
    icon: Info,
    btnVariant: 'primary',
    noteBox: 'bg-sky-50 border-sky-500/20 text-sky-600',
  },
};

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  tone = 'danger',
  title = 'Confirm action',
  subject,
  description,
  impacts = [],
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  warningNote,
}) {
  const style = TONE_MAP[tone] || TONE_MAP.danger;
  const Icon = style.icon;

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0 bg-cocoa-900/40 backdrop-blur-xs"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="relative w-full max-w-md glass-surface-strong rounded-t-2xl sm:rounded-2xl overflow-hidden"
          >
            {/* Top accent bar */}
            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${style.ring}`}>
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${style.iconBg}`}>
                    <Icon size={17} />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-lg hover:bg-cream-100 text-cocoa-400 hover:text-cocoa-700 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Close dialog"
                >
                  <X size={16} />
                </button>
              </div>

              <h3 id="confirm-dialog-title" className="font-display text-lg font-bold text-cocoa-900 mt-4">
                {title}
              </h3>

              {subject && (
                <div className="mt-2 inline-flex items-center px-2.5 py-1 rounded-lg bg-cream-100/90 border border-cream-200 text-xs font-semibold text-cocoa-900 num max-w-full">
                  <span className="truncate">{subject}</span>
                </div>
              )}

              {description && (
                <p className="text-sm text-cocoa-600 mt-2.5 leading-relaxed">
                  {description}
                </p>
              )}

              {impacts.length > 0 && (
                <div className="mt-4 p-3 rounded-xl bg-cream-50/90 border border-cream-200 space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-cocoa-400">
                    What will happen
                  </p>
                  <ul className="space-y-1">
                    {impacts.map((item, i) => (
                      <li key={i} className="text-xs text-cocoa-700 flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-berry-500 mt-1.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {warningNote && (
                <div className={`mt-3.5 px-3 py-2 rounded-lg border text-xs leading-relaxed ${style.noteBox}`}>
                  {warningNote}
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 sm:px-6 bg-cream-50/75 border-t border-cream-200/80 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
                {cancelLabel}
              </Button>
              <Button variant={style.btnVariant} onClick={onConfirm} className="w-full sm:w-auto">
                {confirmLabel}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
