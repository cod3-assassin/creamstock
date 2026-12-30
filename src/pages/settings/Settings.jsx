import { useState } from 'react';
import {
  Settings as SettingsIcon, Building2, Percent, RotateCcw, Save,
  Phone, Mail, MapPin, Receipt, Database, FlaskConical,
} from 'lucide-react';
import PageHeader from '../../components/layout/PageHeader';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Dropdown from '../../components/ui/Dropdown';
import Button from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Pill from '../../components/ui/Pill';
import { useToast } from '../../components/ui/Toast';
import { useSettings } from '../../contexts/SettingsContext';
import { useFactory } from '../../contexts/FactoryContext';
import { CURRENCIES, DATE_FORMATS } from '../../data/options';

export default function Settings() {
  const toast = useToast();
  const { settings, saveSettings, updateSection } = useSettings();
  const { dataMode, resetDemoData, switchDataMode } = useFactory();
  const [resetOpen, setResetOpen] = useState(false);
  const [modeSwitchTo, setModeSwitchTo] = useState(null);

  const setCompany = (key, value) => updateSection('company', { [key]: value });
  const setDefault = (key, value) => updateSection('defaults', { [key]: value });
  const setPreference = (key, value) => updateSection('preferences', { [key]: value });

  const save = () => {
    saveSettings(settings);
    toast.success('Settings saved & applied across all modules');
  };

  const confirmReset = () => {
    resetDemoData();
    setResetOpen(false);
    toast.success('All demo data restored live');
  };

  const requestModeSwitch = (next) => {
    if (next === dataMode) return;
    setModeSwitchTo(next);
  };

  const confirmModeSwitch = () => {
    if (!modeSwitchTo) return;
    switchDataMode(modeSwitchTo);
    toast.success(`Switched to ${modeSwitchTo === 'live' ? 'Live' : 'Demo'} mode`);
    setModeSwitchTo(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        subtitle="Changes apply immediately to invoices, sales GST, stock bars, and currency across the factory."
        actions={<Button onClick={save}><Save size={14} /> Save changes</Button>}
      />

      {/* Company profile */}
      <Card>
        <div className="flex items-start gap-3 mb-5 pb-4 border-b border-cream-200">
          <div className="w-10 h-10 rounded-xl bg-berry-100 text-berry-600 flex items-center justify-center shrink-0">
            <Building2 size={19} />
          </div>
          <div>
            <h3 className="font-display text-lg font-semibold text-cocoa-900">Company profile</h3>
            <p className="text-xs text-cocoa-400 mt-0.5">Appears in the sidebar, dashboard header, and every printed invoice.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Company name" icon={Building2} value={settings.company.name} onChange={(e) => setCompany('name', e.target.value)} />
          <Input label="Tagline" value={settings.company.tagline} onChange={(e) => setCompany('tagline', e.target.value)} />
          <Input label="Address" icon={MapPin} value={settings.company.address} onChange={(e) => setCompany('address', e.target.value)} className="md:col-span-2" />
          <Input label="GSTIN" icon={Receipt} value={settings.company.gstin} onChange={(e) => setCompany('gstin', e.target.value)} />
          <Input label="Phone" icon={Phone} value={settings.company.phone} onChange={(e) => setCompany('phone', e.target.value)} />
          <Input label="Email" icon={Mail} value={settings.company.email} onChange={(e) => setCompany('email', e.target.value)} className="md:col-span-2" />
        </div>
      </Card>

      {/* Defaults */}
      <Card>
        <div className="flex items-start gap-3 mb-5 pb-4 border-b border-cream-200">
          <div className="w-10 h-10 rounded-xl bg-plum-100 text-plum-600 flex items-center justify-center shrink-0">
            <Percent size={19} />
          </div>
          <div>
            <h3 className="font-display text-lg font-semibold text-cocoa-900">Defaults & calculations</h3>
            <p className="text-xs text-cocoa-400 mt-0.5">Live defaults used by Sales, Billing, Inventory bars & Reports.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="Default tax %" icon={Percent} type="number" min="0" max="100" step="0.1"
            value={settings.defaults.taxPercent}
            onChange={(e) => setDefault('taxPercent', Number(e.target.value))}
            hint="Used by new sales orders & invoices."
          />
          <Dropdown
            label="Currency symbol" icon={Receipt} options={CURRENCIES}
            value={settings.defaults.currency}
            onChange={(v) => setDefault('currency', v)}
          />
          <Input
            label="Low-stock buffer" icon={Percent} type="number" min="1" step="0.1"
            value={settings.defaults.lowStockBuffer}
            onChange={(e) => setDefault('lowStockBuffer', Number(e.target.value))}
            hint="Multiplier for target stock progress bars."
          />
        </div>
      </Card>

      {/* Preferences */}
      <Card>
        <div className="flex items-start gap-3 mb-5 pb-4 border-b border-cream-200">
          <div className="w-10 h-10 rounded-xl bg-mango-100 text-mango-600 flex items-center justify-center shrink-0">
            <SettingsIcon size={19} />
          </div>
          <div>
            <h3 className="font-display text-lg font-semibold text-cocoa-900">Display preferences</h3>
            <p className="text-xs text-cocoa-400 mt-0.5">Controls date formatting and out-of-stock visibility everywhere.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Dropdown
            label="Date format" options={DATE_FORMATS}
            value={settings.preferences.dateFormat}
            onChange={(v) => setPreference('dateFormat', v)}
          />
          <Dropdown
            label="Show zero-stock items"
            options={[
              { value: 'true', label: 'Yes — keep visible' },
              { value: 'false', label: 'No — hide them' },
            ]}
            value={String(settings.preferences.showZeroStock)}
            onChange={(v) => setPreference('showZeroStock', v === 'true')}
            hint="Hides zero-stock rows on Raw Materials, Products & Boxes."
          />
        </div>
      </Card>

      {/* Data mode */}
      <Card>
        <div className="flex items-start gap-3 mb-5 pb-4 border-b border-cream-200">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            dataMode === 'demo' ? 'bg-mango-100 text-mango-600' : 'bg-mint-100 text-mint-600'
          }`}>
            {dataMode === 'demo' ? <FlaskConical size={19} /> : <Database size={19} />}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-display text-lg font-semibold text-cocoa-900">Data mode</h3>
              <Pill color={dataMode === 'demo' ? 'mango' : 'mint'}>
                {dataMode === 'demo' ? 'Demo' : 'Live'}
              </Pill>
            </div>
            <p className="text-xs text-cocoa-400 mt-0.5">Switch instantly without reloading — choose sample data or a clean slate.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => requestModeSwitch('demo')}
            className={`text-left p-4 rounded-xl border-2 transition-all cursor-pointer ${
              dataMode === 'demo'
                ? 'border-mango-500 bg-mango-50'
                : 'border-cream-200 bg-cream-50/50 hover:border-mango-500/40'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <FlaskConical size={16} className="text-mango-600" />
              <span className="font-semibold text-cocoa-900">Demo mode</span>
            </div>
            <p className="text-xs text-cocoa-500">
              Pre-loaded with connected ingredients, products, batches, orders, and invoices.
            </p>
          </button>

          <button
            type="button"
            onClick={() => requestModeSwitch('live')}
            className={`text-left p-4 rounded-xl border-2 transition-all cursor-pointer ${
              dataMode === 'live'
                ? 'border-mint-500 bg-mint-50'
                : 'border-cream-200 bg-cream-50/50 hover:border-mint-500/40'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <Database size={16} className="text-mint-600" />
              <span className="font-semibold text-cocoa-900">Live mode</span>
            </div>
            <p className="text-xs text-cocoa-500">
              Start with an empty factory database. Enter your real inventory, batches, and sales.
            </p>
          </button>
        </div>

        <p className="text-xs text-cocoa-400 mt-4 italic">
          Data is stored locally in your browser (`localStorage`). Switching modes clears existing collections.
        </p>
      </Card>

      {/* Reset */}
      <Card className="border-chili-500/25">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-chili-100 text-chili-600 flex items-center justify-center shrink-0">
              <RotateCcw size={19} />
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-cocoa-900">Reset demo data</h3>
              <p className="text-xs text-cocoa-400 mt-0.5">
                Restores all factory collections and settings to default sample records.
              </p>
            </div>
          </div>
          <Button variant="danger" onClick={() => setResetOpen(true)} className="shrink-0">
            <RotateCcw size={14} /> Reset all data
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={confirmReset}
        tone="reset"
        title="Reset all factory data?"
        description="All current edits will be replaced with the default sample dataset across every module."
        impacts={[
          'Restore sample raw materials, suppliers & storage rooms',
          'Restore sample production batches, products & boxes',
          'Restore sample sales orders, invoices & settings',
        ]}
        warningNote="This action cannot be undone."
        confirmLabel="Reset everything"
      />

      <ConfirmDialog
        open={!!modeSwitchTo}
        onClose={() => setModeSwitchTo(null)}
        onConfirm={confirmModeSwitch}
        tone="warning"
        title={modeSwitchTo === 'live' ? 'Switch to Live mode?' : 'Switch to Demo mode?'}
        subject={modeSwitchTo === 'live' ? 'Empty clean database' : 'Pre-loaded sample factory'}
        description={
          modeSwitchTo === 'live'
            ? 'Start with a completely blank database ready for your real factory records.'
            : 'Load connected sample ingredients, batches, sales orders, and invoices to explore.'
        }
        warningNote="Switching mode clears all existing data stored in your browser."
        confirmLabel="Wipe & switch mode"
      />
    </div>
  );
}
