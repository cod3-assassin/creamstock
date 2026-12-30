import { useState } from 'react';
import { Snowflake, Tag, MapPin, Scale, Thermometer, FileText } from 'lucide-react';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Dropdown from '../../../components/ui/Dropdown';
import FormIntro from '../../../components/ui/FormIntro';
import { toOptions } from '../../../lib/options';
import { STORAGE_TYPES } from '../../../data/options';

const EMPTY = {
  name: '', type: 'Cold Room', location: '', capacity: 0, used: 0, temp: -18, notes: '',
};

export default function StorageForm({ initial = null, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => (initial ? { ...EMPTY, ...initial } : EMPTY));
  const [errors, setErrors] = useState({});

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (Number(form.capacity) <= 0) e.capacity = 'Capacity must be greater than 0';
    if (Number(form.used) < 0) e.used = 'Used cannot be negative';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      ...form,
      capacity: Number(form.capacity),
      used: Number(form.used),
      temp: Number(form.temp),
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <FormIntro
        icon={Snowflake}
        title={initial ? 'Edit storage location' : 'Add a storage location'}
        description="Renaming a location updates linked raw materials, batches, and orders automatically."
        tone="sky"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input label="Location name" icon={Tag} placeholder="e.g. Cold Room A"
          value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} />
        <Dropdown label="Type" icon={Snowflake} options={toOptions(STORAGE_TYPES)}
          value={form.type} onChange={(v) => set('type', v)} allowCustom customLabel="Add type" />
        <Input label="Physical location" icon={MapPin} placeholder="e.g. Block A · Ground Floor"
          value={form.location} onChange={(e) => set('location', e.target.value)} />
        <Input label="Temperature (°C)" icon={Thermometer} type="number" step="0.1"
          value={form.temp} onChange={(e) => set('temp', e.target.value)} />
        <Input label="Capacity (units)" icon={Scale} type="number" min="1"
          value={form.capacity} onChange={(e) => set('capacity', e.target.value)} error={errors.capacity} />
        <Input label="Used (units)" icon={Scale} type="number" min="0"
          value={form.used} onChange={(e) => set('used', e.target.value)} error={errors.used} />
        <Input label="Notes" icon={FileText} placeholder="Optional — anything worth remembering"
          value={form.notes} onChange={(e) => set('notes', e.target.value)}
          className="md:col-span-2" />
      </div>

      <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-cream-200">
        <Button variant="secondary" type="button" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{initial ? 'Save changes' : 'Add location'}</Button>
      </div>
    </form>
  );
}
