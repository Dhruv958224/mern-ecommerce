import { useState } from 'react';
import useAuth from '../../hooks/useAuth';
import FormInput from './FormInput';
import Button from './Button';
import { INDIAN_STATES } from '../../utils/constants';
import {
  validateRequired,
  validatePhone,
  validatePincode,
  hasErrors,
} from '../../utils/validators';

const TYPES = [
  { value: 'home', label: 'Home' },
  { value: 'work', label: 'Work' },
  { value: 'other', label: 'Other' },
];

export default function AddressForm({
  initial,
  onSubmit,
  onCancel,
  submitting = false,
  submitLabel = 'Save address',
}) {
  const { user } = useAuth();

  const [form, setForm] = useState({
    fullName: initial?.fullName ?? user?.name ?? '',
    phone: initial?.phone ?? user?.phone ?? '',
    line1: initial?.line1 ?? '',
    line2: initial?.line2 ?? '',
    city: initial?.city ?? '',
    state: initial?.state ?? '',
    postalCode: initial?.postalCode ?? '',
    addressType: initial?.addressType ?? 'home',
    isDefault: initial?.isDefault ?? false,
  });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const newErrors = {
      fullName: validateRequired(form.fullName, 'Full name', 60),
      phone: validatePhone(form.phone),
      line1: validateRequired(form.line1, 'Address line 1'),
      line2: form.line2.trim().length > 120 ? 'Address line 2 cannot exceed 120 characters' : '',
      city: validateRequired(form.city, 'City', 60),
      state: form.state ? '' : 'Please select a state',
      postalCode: validatePincode(form.postalCode),
    };
    setErrors(newErrors);
    if (hasErrors(newErrors)) return;

    onSubmit({
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      line1: form.line1.trim(),
      line2: form.line2.trim(),
      city: form.city.trim(),
      state: form.state,
      postalCode: form.postalCode.trim(),
      addressType: form.addressType,
      isDefault: form.isDefault,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormInput label="Full name" name="fullName" value={form.fullName} onChange={handleChange} error={errors.fullName} autoComplete="name" />
        <FormInput label="Mobile number" name="phone" value={form.phone} onChange={handleChange} error={errors.phone} placeholder="10-digit number" autoComplete="tel-national" />
      </div>
      <FormInput label="Address line 1" name="line1" value={form.line1} onChange={handleChange} error={errors.line1} placeholder="House no., building, street" autoComplete="address-line1" />
      <FormInput label="Address line 2 (optional)" name="line2" value={form.line2} onChange={handleChange} error={errors.line2} placeholder="Area, landmark" autoComplete="address-line2" />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormInput label="City" name="city" value={form.city} onChange={handleChange} error={errors.city} autoComplete="address-level2" />
        <FormInput label="PIN code" name="postalCode" value={form.postalCode} onChange={handleChange} error={errors.postalCode} placeholder="6 digits" autoComplete="postal-code" />
      </div>

      <div>
        <label htmlFor="state" className="mb-1.5 block text-sm font-medium text-gray-700">State</label>
        <select
          id="state"
          name="state"
          value={form.state}
          onChange={handleChange}
          className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm outline-none focus:ring-2 ${
            errors.state
              ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
              : 'border-gray-300 focus:border-brand-500 focus:ring-brand-100'
          }`}
        >
          <option value="">Select state</option>
          {INDIAN_STATES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        {errors.state && <p className="mt-1 text-xs text-red-600">{errors.state}</p>}
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-gray-700">Address type</p>
        <div className="flex gap-2">
          {TYPES.map((t) => (
            <label
              key={t.value}
              className={`cursor-pointer rounded-lg border px-4 py-2 text-sm font-medium transition ${
                form.addressType === t.value
                  ? 'border-brand-600 bg-brand-50 text-brand-700'
                  : 'border-gray-300 hover:border-gray-400'
              }`}
            >
              <input
                type="radio"
                name="addressType"
                value={t.value}
                checked={form.addressType === t.value}
                onChange={handleChange}
                className="sr-only"
              />
              {t.label}
            </label>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={form.isDefault}
          disabled={initial?.isDefault}
          onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))}
          className="h-4 w-4 rounded border-gray-300 accent-brand-600"
        />
        Make this my default address
      </label>

      <div className="flex justify-end gap-3 pt-2">
        <Button variant="outline" onClick={onCancel} disabled={submitting}>Cancel</Button>
        <Button type="submit" loading={submitting}>{submitLabel}</Button>
      </div>
    </form>
  );
}