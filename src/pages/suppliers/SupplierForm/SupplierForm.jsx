import { useState } from 'react';
import { Tag, User, Phone, Mail, MapPin, Package, Truck } from 'lucide-react';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import FormIntro from '../../../components/ui/FormIntro';

const EMPTY = { name: '', contact: '', phone: '', email: '', city: '', materials: '' };

const buildInitial = (initial) =>
  initial
    ? {
        ...EMPTY,
        ...initial,
        materials: Array.isArray(initial.materials)
          ? initial.materials.join(', ')
          : (initial.materials || ''),
      }
    : EMPTY;

export default function SupplierForm({ initial = null, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => buildInitial(initial));
  const [errors, setErrors] = useState({});

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.contact.trim()) e.contact = 'Contact person is required';
    if (!form.phone.trim()) e.phone = 'Phone is required';
    else if (!/^\d{10}$/.test(form.phone.trim())) e.phone = 'Enter a 10-digit phone number';
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      ...form,
      materials: form.materials.split(',').map((s) => s.trim()).filter(Boolean),
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <FormIntro
        icon={Truck}
        title={initial ? 'Edit supplier' : 'Add a supplier'}
        description="Renaming a supplier automatically updates all linked raw materials."
        tone="mint"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Supplier name" icon={Tag}
          placeholder="e.g. Gokul Dairy"
          value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name}
        />
        <Input
          label="Contact person" icon={User}
          placeholder="e.g. Rajesh Patel"
          value={form.contact} onChange={(e) => set('contact', e.target.value)} error={errors.contact}
        />
        <Input
          label="Phone" icon={Phone}
          placeholder="10-digit number"
          value={form.phone} onChange={(e) => set('phone', e.target.value)} error={errors.phone}
        />
        <Input
          label="Email" icon={Mail} type="email"
          placeholder="sales@supplier.in"
          value={form.email} onChange={(e) => set('email', e.target.value)} error={errors.email}
        />
        <Input
          label="City" icon={MapPin}
          placeholder="e.g. Anand"
          value={form.city} onChange={(e) => set('city', e.target.value)}
        />
        <Input
          label="Materials supplied" icon={Package}
          placeholder="Milk, Cream, Milk Powder"
          value={form.materials} onChange={(e) => set('materials', e.target.value)}
          hint="Separate with commas — shown as tags."
        />
      </div>

      <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-cream-200">
        <Button variant="secondary" type="button" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{initial ? 'Save changes' : 'Add supplier'}</Button>
      </div>
    </form>
  );
}
