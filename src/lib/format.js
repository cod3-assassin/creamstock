import { getConfig } from './config';

export const currency = (n, overrideSymbol) => {
  const symbol = overrideSymbol ?? getConfig().currency ?? '₹';
  return symbol + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
};

export const num = (n) =>
  Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

export const date = (d, overrideFormat) => {
  if (!d) return '—';
  const dateFormat = overrideFormat ?? getConfig().dateFormat ?? 'DD MMM YYYY';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return String(d);
  if (dateFormat === 'MM/DD/YYYY') {
    return dt.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
  }
  if (dateFormat === 'YYYY-MM-DD') {
    return dt.toISOString().slice(0, 10);
  }
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const today = () => new Date().toISOString().slice(0, 10);

export const addDays = (dateStr, days) => {
  const dt = dateStr ? new Date(dateStr) : new Date();
  if (Number.isNaN(dt.getTime())) return today();
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().slice(0, 10);
};

export const daysLeft = (d) => {
  if (!d) return null;
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return null;
  const startToday = new Date();
  startToday.setHours(0, 0, 0, 0);
  return Math.ceil((dt - startToday) / 86400000);
};
