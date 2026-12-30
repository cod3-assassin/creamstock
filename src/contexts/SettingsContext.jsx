import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { collection } from '../lib/storage';
import { invalidateConfig } from '../lib/config';
import { seedSettings } from '../data/seedSettings';

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettingsState] = useState(() =>
    collection.get('settings', seedSettings)
  );

  const saveSettings = useCallback((next) => {
    collection.set('settings', next);
    invalidateConfig();
    setSettingsState(next);
  }, []);

  const updateSection = useCallback((section, patch) => {
    setSettingsState((prev) => {
      const next = { ...prev, [section]: { ...prev[section], ...patch } };
      collection.set('settings', next);
      invalidateConfig();
      return next;
    });
  }, []);

  const resetSettings = useCallback(() => {
    collection.set('settings', seedSettings);
    invalidateConfig();
    setSettingsState(seedSettings);
  }, []);

  const value = useMemo(() => ({
    settings,
    saveSettings,
    updateSection,
    resetSettings,
    config: {
      company: settings.company,
      taxPercent: Number(settings.defaults?.taxPercent ?? 5),
      currency: settings.defaults?.currency || '₹',
      lowStockBuffer: Number(settings.defaults?.lowStockBuffer ?? 1.5),
      dateFormat: settings.preferences?.dateFormat || 'DD MMM YYYY',
      showZeroStock: settings.preferences?.showZeroStock ?? true,
    },
  }), [settings, saveSettings, updateSection, resetSettings]);

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useSettings = () => {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
};
