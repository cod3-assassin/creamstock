import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check, Search, Plus } from 'lucide-react';

export default function Dropdown({
  label,
  icon: Icon,
  error,
  hint,
  options = [],
  value,
  onChange,
  placeholder = 'Select an option',
  searchable = false,
  allowCustom = false,
  customLabel = 'Add custom',
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlighted, setHighlighted] = useState(0);
  const [coords, setCoords] = useState(null);

  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);

  const showSearch = searchable || allowCustom;
  const trimmedQuery = query.trim();

  const selectedOption = options.find((o) => String(o.value) === String(value));
  const isCustomSelected = Boolean(allowCustom && value && !selectedOption);

  const filtered = showSearch && trimmedQuery
    ? options.filter((o) => String(o.label).toLowerCase().includes(trimmedQuery.toLowerCase()))
    : options;

  const hasExactMatch = trimmedQuery
    ? options.some(
        (o) =>
          String(o.label).toLowerCase() === trimmedQuery.toLowerCase() ||
          String(o.value).toLowerCase() === trimmedQuery.toLowerCase()
      )
    : true;

  const showCustomOption = Boolean(allowCustom && trimmedQuery && !hasExactMatch);

  const calcCoords = () => {
    const el = triggerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 8;

    const minMenuW = Math.max(rect.width, 180);
    const width = Math.min(minMenuW, viewportW - margin * 2);
    let left = rect.left;
    if (left + width > viewportW - margin) {
      left = viewportW - width - margin;
    }
    if (left < margin) left = margin;

    const spaceBelow = viewportH - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const estimatedHeight = Math.min((showSearch ? 52 : 0) + Math.max(options.length, 1) * 38 + 44, 290);
    const openUp = spaceBelow < Math.min(estimatedHeight, 230) && spaceAbove > spaceBelow;
    const maxHeight = Math.max(Math.min(openUp ? spaceAbove - 6 : spaceBelow - 6, 260), 120);

    return {
      left,
      width,
      maxHeight,
      openUp,
      top: openUp ? undefined : rect.bottom + 6,
      bottom: openUp ? viewportH - rect.top + 6 : undefined,
    };
  };

  const closeMenu = () => {
    setOpen(false);
    setQuery('');
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      const target = e.target;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
      setQuery('');
    };
    const onReposition = () => {
      const el = triggerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportW = window.innerWidth;
      const viewportH = window.innerHeight;
      const margin = 8;
      const width = Math.min(Math.max(rect.width, 180), viewportW - margin * 2);
      let left = rect.left;
      if (left + width > viewportW - margin) left = viewportW - width - margin;
      if (left < margin) left = margin;
      const spaceBelow = viewportH - rect.bottom - margin;
      const spaceAbove = rect.top - margin;
      const estimatedHeight = Math.min((showSearch ? 52 : 0) + Math.max(options.length, 1) * 38 + 44, 290);
      const openUp = spaceBelow < Math.min(estimatedHeight, 230) && spaceAbove > spaceBelow;
      const maxHeight = Math.max(Math.min(openUp ? spaceAbove - 6 : spaceBelow - 6, 260), 120);
      setCoords({
        left,
        width,
        maxHeight,
        openUp,
        top: openUp ? undefined : rect.bottom + 6,
        bottom: openUp ? viewportH - rect.top + 6 : undefined,
      });
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open, options.length, showSearch]);

  useEffect(() => {
    if (open && showSearch && searchRef.current) {
      searchRef.current.focus({ preventScroll: true });
    }
  }, [open, showSearch]);

  const toggleOpen = () => {
    if (open) {
      closeMenu();
      return;
    }
    const nextCoords = calcCoords();
    if (nextCoords) setCoords(nextCoords);
    const idx = options.findIndex((o) => String(o.value) === String(value));
    setHighlighted(idx >= 0 ? idx : 0);
    setOpen(true);
  };

  const pickValue = (nextVal) => {
    onChange?.(nextVal);
    closeMenu();
  };

  const handleKeyDown = (e) => {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        toggleOpen();
      }
      return;
    }
    const maxIdx = Math.max(filtered.length + (showCustomOption ? 1 : 0) - 1, 0);
    if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlighted((h) => Math.min(h + 1, maxIdx));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlighted((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered.length > 0 && highlighted < filtered.length) {
        pickValue(filtered[highlighted].value);
      } else if (showCustomOption) {
        pickValue(trimmedQuery);
      }
    }
  };

  const menu = (
    <AnimatePresence>
      {open && coords && (
        <motion.div
          ref={menuRef}
          initial={{ opacity: 0, y: coords.openUp ? 4 : -4, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: coords.openUp ? 4 : -4, scale: 0.98 }}
          transition={{ duration: 0.13, ease: 'easeOut' }}
          role="listbox"
          style={{
            position: 'fixed',
            left: coords.left,
            top: coords.top,
            bottom: coords.bottom,
            width: coords.width,
            zIndex: 9999,
          }}
          className="glass-dropdown rounded-xl overflow-hidden"
        >
          {showSearch && (
            <div className="p-2 border-b border-cream-200/80 bg-cream-50/70">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cocoa-400 pointer-events-none" />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setHighlighted(0);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={allowCustom ? 'Search or type custom…' : 'Search…'}
                  className="w-full pl-8 pr-2.5 py-1.5 text-sm rounded-lg bg-white border border-cream-200 text-cocoa-900 placeholder-cocoa-300 outline-none focus:border-berry-500 focus:ring-2 focus:ring-berry-100"
                />
              </div>
            </div>
          )}

          <ul
            className="overflow-y-auto py-1"
            style={{ maxHeight: showSearch ? Math.max(coords.maxHeight - 52, 80) : coords.maxHeight }}
          >
            {filtered.length === 0 && !showCustomOption && (
              <li className="px-3 py-3 text-xs text-cocoa-400 text-center">No matches found</li>
            )}

            {filtered.map((opt, i) => {
              const isSelected = String(opt.value) === String(value);
              const isHighlighted = i === highlighted;
              return (
                <li key={String(opt.value)}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlighted(i)}
                    onClick={() => pickValue(opt.value)}
                    className={`w-full px-3 py-2 text-sm text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isHighlighted && !isSelected ? 'bg-cream-100/80' : ''
                    } ${isSelected ? 'text-berry-600 font-medium bg-berry-50' : 'text-cocoa-700'}`}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{opt.label}</div>
                      {opt.hint && (
                        <div className="text-[11px] text-cocoa-400 truncate font-normal">{opt.hint}</div>
                      )}
                    </div>
                    {isSelected && <Check size={14} className="text-berry-500 shrink-0" />}
                  </button>
                </li>
              );
            })}

            {showCustomOption && (
              <li className={filtered.length > 0 ? 'mt-1 pt-1 border-t border-cream-200/70' : ''}>
                <button
                  type="button"
                  role="option"
                  aria-selected={false}
                  onMouseEnter={() => setHighlighted(filtered.length)}
                  onClick={() => pickValue(trimmedQuery)}
                  className={`w-full px-3 py-2 text-sm text-left flex items-center gap-2 transition-colors cursor-pointer text-berry-600 font-medium ${
                    highlighted === filtered.length ? 'bg-berry-50' : 'hover:bg-berry-50/70'
                  }`}
                >
                  <span className="w-5 h-5 rounded-md bg-berry-100 text-berry-600 flex items-center justify-center shrink-0">
                    <Plus size={12} />
                  </span>
                  <span className="truncate">
                    {customLabel}: <strong className="font-semibold">&ldquo;{trimmedQuery}&rdquo;</strong>
                  </span>
                </button>
              </li>
            )}
          </ul>

          {allowCustom && !trimmedQuery && (
            <div className="px-3 py-1.5 bg-cream-50/70 border-t border-cream-200/70 text-[10px] text-cocoa-400">
              Not listed? Type a custom name above and press Enter.
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  const displayLabel = selectedOption ? selectedOption.label : isCustomSelected ? value : '';

  return (
    <div className={className}>
      {label && (
        <label className="flex items-center gap-1.5 text-xs font-medium text-cocoa-600 mb-1.5">
          {Icon && <Icon size={13} className="text-berry-500 shrink-0" />}
          <span>{label}</span>
        </label>
      )}

      <button
        ref={triggerRef}
        type="button"
        onClick={toggleOpen}
        onKeyDown={handleKeyDown}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`w-full px-3 py-2 rounded-lg glass-panel text-sm text-left flex items-center justify-between gap-2 transition-all focus:outline-none focus:border-berry-500 focus:ring-2 focus:ring-berry-100 cursor-pointer ${
          open ? 'border-berry-500 ring-2 ring-berry-100 bg-white/90' : 'hover:border-cream-300 hover:bg-white/75'
        } ${error ? 'border-chili-500' : 'border-cream-200'}`}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <span className={`truncate ${displayLabel ? 'text-cocoa-900 font-medium' : 'text-cocoa-300'}`}>
            {displayLabel || placeholder}
          </span>
          {isCustomSelected && (
            <span className="px-1.5 py-0.5 rounded bg-berry-100 text-berry-600 text-[9px] font-semibold uppercase tracking-wide shrink-0">
              Custom
            </span>
          )}
        </span>
        <ChevronDown
          size={15}
          className={`text-cocoa-400 shrink-0 transition-transform duration-150 ${open ? 'rotate-180 text-berry-500' : ''}`}
        />
      </button>

      {typeof document !== 'undefined' && createPortal(menu, document.body)}

      {error && <p className="mt-1 text-xs text-chili-500">{error}</p>}
      {hint && !error && <p className="mt-1 text-[11px] text-cocoa-400">{hint}</p>}
    </div>
  );
}
