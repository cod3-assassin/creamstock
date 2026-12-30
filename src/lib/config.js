import { collection } from './storage';
import { seedSettings } from '../data/seedSettings';

let cache = null;

export const getConfig = () => {
  if (cache) return cache;
  const s = collection.get('settings', seedSettings);
  cache = {
    company: s.company,
    taxPercent: s.defaults.taxPercent,
    currency: s.defaults.currency,
    lowStockBuffer: s.defaults.lowStockBuffer,
    dateFormat: s.preferences.dateFormat,
    showZeroStock: s.preferences.showZeroStock,
  };
  return cache;
};

// Called whenever settings change so subsequent reads see the new values.
export const invalidateConfig = () => {
  cache = null;
};