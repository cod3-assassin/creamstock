// Stock status for raw materials / products / packaging
export const stockStatus = (qty, reorderLevel) => {
  const q = Number(qty || 0);
  const r = Number(reorderLevel || 0);
  if (q <= 0) return 'out';
  if (q <= r) return 'low';
  return 'ok';
};

// Target stock calculated from reorder level & settings buffer
export const stockTarget = (reorderLevel, buffer = 2) => {
  const r = Number(reorderLevel || 0);
  const b = Math.max(Number(buffer || 1.5), 1);
  return Math.max(Math.round(r * b), 1);
};

// Total value of a stock item
export const stockValue = (qty, unitCost) => Number(qty || 0) * Number(unitCost || 0);

// Profit margin %
export const marginPercent = (price, cost) => {
  const p = Number(price || 0);
  const c = Number(cost || 0);
  if (p <= 0) return 0;
  return Math.round(((p - c) / p) * 100);
};

// Invoice / sale order line total
export const lineTotal = (qty, rate) => Number(qty || 0) * Number(rate || 0);

// Subtotal, tax, total for an array of line items
export const invoiceTotal = (items = [], taxPercent = 0) => {
  const safe = Array.isArray(items) ? items : [];
  const subtotal = safe.reduce((s, i) => s + lineTotal(i.qty, i.rate), 0);
  const tax = (subtotal * Number(taxPercent || 0)) / 100;
  return { subtotal, tax, total: subtotal + tax };
};

// Sum helper — safe against undefined / non-array
export const sum = (arr, key) => {
  if (!Array.isArray(arr)) return 0;
  return arr.reduce((s, x) => s + Number(x?.[key] || 0), 0);
};

// Production yield %: 1 kg mix ~ 2 standard 500ml units (capped at 100 for bar visual)
export const yieldPercent = (produced, inputKg) => {
  const inp = Number(inputKg || 0);
  const out = Number(produced || 0);
  if (inp <= 0 || out <= 0) return 0;
  return Math.round((out / (inp * 2)) * 100);
};

// Generate sequential code like B-2026-106, SO-1046, INV-2026-045
export const nextCode = (items = [], field, prefix, fallbackStart = 1) => {
  let maxNum = fallbackStart - 1;
  items.forEach((item) => {
    const val = String(item?.[field] || '');
    const m = val.match(/(\d+)$/);
    if (m) {
      const n = Number(m[1]);
      if (n > maxNum) maxNum = n;
    }
  });
  const next = maxNum + 1;
  const padLen = prefix.includes('INV') || prefix.includes('B-') ? 3 : 0;
  return `${prefix}${padLen ? String(next).padStart(padLen, '0') : next}`;
};
