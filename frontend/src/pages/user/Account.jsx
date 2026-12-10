
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package, MapPin, Heart, LayoutDashboard, LogOut } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import userService from '../../services/userService';
import authService from '../../services/authService';
import FormInput from '../../components/common/FormInput';
import Button from '../../components/common/Button';
import { formatDate } from '../../utils/format';
import {
  validateName,
  validatePhone,
  validatePassword,
  validateConfirmPassword,
  hasErrors,
} from '../../utils/validators';
import ThemeToggle from '../../components/common/ThemeToggle';

const LINKS = [
  { to: '/orders', icon: Package, title: 'My Orders', text: 'Track, view or cancel orders' },
  { to: '/account/addresses', icon: MapPin, title: 'Addresses', text: 'Manage delivery addresses' },
  { to: '/wishlist', icon: Heart, title: 'Wishlist', text: 'Products you saved for later' },
];

const card = 'rounded-2xl bg-white p-6 ring-1 ring-gray-200';

function ProfileForm() {
  const { user, setUser } = useAuth();

  const [form, setForm] = useState({ name: user.name, phone: user.phone || '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const dirty =
    form.name.trim() !== user.name ||
    form.phone.trim() !== (user.phone || '');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {
      name: validateName(form.name),
      phone: form.phone.trim() ? validatePhone(form.phone) : '',
    };

    setErrors(newErrors);
    if (hasErrors(newErrors)) return;

    setSaving(true);

    try {
      const data = await userService.updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim(),
      });

      setUser(data.user);
      setForm({ name: data.user.name, phone: data.user.phone || '' });
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={card}>
      <h2 className="font-semibold">Profile details</h2>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <FormInput
          label="Full name"
          name="name"
          value={form.name}
          onChange={handleChange}
          error={errors.name}
          autoComplete="name"
        />

        <div>
          <FormInput
            label="Email"
            name="email"
            type="email"
            value={user.email}
            onChange={() => {}}
            disabled
          />
          <p className="mt-1 text-xs text-gray-500">
            Your email is your login and cannot be changed here.
          </p>
        </div>

        <FormInput
          label="Mobile number (optional)"
          name="phone"
          value={form.phone}
          onChange={handleChange}
          error={errors.phone}
          placeholder="10-digit number"
          autoComplete="tel-national"
        />

        <div className="flex items-center justify-end gap-3">
          {dirty && (
            <Button
              variant="outline"
              onClick={() => {
                setForm({ name: user.name, phone: user.phone || '' });
                setErrors({});
              }}
              disabled={saving}
            >
              Reset
            </Button>
          )}

          <Button type="submit" loading={saving} disabled={!dirty}>
            Save changes
          </Button>
        </div>
      </form>
    </section>
  );
}

function PasswordForm() {
  const { setUser } = useAuth();

  const empty = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  };

  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {
      currentPassword: form.currentPassword
        ? ''
        : 'Current password is required',

      newPassword:
        validatePassword(form.newPassword) ||
        (form.newPassword === form.currentPassword
          ? 'New password must be different from the current one'
          : ''),

      confirmPassword: validateConfirmPassword(
        form.newPassword,
        form.confirmPassword
      ),
    };

    setErrors(newErrors);
    if (hasErrors(newErrors)) return;

    setSaving(true);

    try {
      const data = await authService.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });

      setUser(data.user);
      setForm(empty);

      toast.success(
        'Password updated. Your other devices have been signed out.'
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={card}>
      <h2 className="font-semibold">Change password</h2>

      <p className="mt-1 text-sm text-gray-500">
        You will stay signed in here. Other devices will be signed out.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <FormInput
          label="Current password"
          name="currentPassword"
          type="password"
          value={form.currentPassword}
          onChange={handleChange}
          error={errors.currentPassword}
          autoComplete="current-password"
        />

        <FormInput
          label="New password"
          name="newPassword"
          type="password"
          value={form.newPassword}
          onChange={handleChange}
          error={errors.newPassword}
          placeholder="At least 8 characters, with a letter and a number"
          autoComplete="new-password"
        />

        <FormInput
          label="Confirm new password"
          name="confirmPassword"
          type="password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          autoComplete="new-password"
        />

        <div className="flex justify-end">
          <Button type="submit" loading={saving}>
            Update password
          </Button>
        </div>
      </form>
    </section>
  );
}

export default function Account() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'My Account | ShopSphere';
  }, []);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/');
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      {/* Account Header */}
      <div
        className={`${card} flex flex-wrap items-center justify-between gap-4`}
      >
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-xl font-bold text-white">
            {user.name.charAt(0).toUpperCase()}
          </span>

          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold">{user.name}</h1>
            <p className="truncate text-sm text-gray-600">{user.email}</p>
            <p className="mt-0.5 text-xs text-gray-500">
              <span className="capitalize">{user.role}</span> since{' '}
              {formatDate(user.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold hover:bg-gray-50"
            >
              <LayoutDashboard size={16} />
              Admin dashboard
            </Link>
          )}

          <Button variant="danger" onClick={handleLogout}>
            <LogOut size={16} />
            Logout
          </Button>
        </div>
      </div>

      {/* Account Navigation Links */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {LINKS.map(({ to, icon: Icon, title, text }) => (
          <Link
            key={to}
            to={to}
            className="rounded-2xl bg-white p-4 ring-1 ring-gray-200 transition hover:shadow-md hover:ring-gray-300"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <Icon size={20} />
            </div>

            <p className="mt-3 text-sm font-semibold">{title}</p>
            <p className="text-xs text-gray-500">{text}</p>
          </Link>
        ))}
      </div>

      {/* Appearance Settings */}
      <section
        className={`${card} mt-6 flex flex-wrap items-center justify-between gap-4`}
      >
        <div>
          <h2 className="font-semibold">Appearance</h2>
          <p className="mt-1 text-sm text-gray-500">
            Choose a light or dark theme, or follow your device setting.
          </p>
        </div>

        <ThemeToggle variant="segmented" showLabels />
      </section>

      {/* Profile and Password Forms */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ProfileForm />
        <PasswordForm />
      </div>
    </section>
  );
}
