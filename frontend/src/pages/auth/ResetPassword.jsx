import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import AuthCard from '../../components/common/AuthCard';
import FormInput from '../../components/common/FormInput';
import Button from '../../components/common/Button';
import {
  validatePassword,
  validateConfirmPassword,
  hasErrors,
} from '../../utils/validators';

export default function ResetPassword() {
  const { token } = useParams();
  const { resetPassword } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {
      password: validatePassword(form.password),
      confirmPassword: validateConfirmPassword(form.password, form.confirmPassword),
    };
    setErrors(newErrors);
    if (hasErrors(newErrors)) return;

    setSubmitting(true);
    try {
      await resetPassword(token, form.password);
      toast.success('Password reset successful. You are now logged in.');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      title="Set a new password"
      subtitle="Choose a strong password you have not used before"
      footer={
        <Link to="/forgot-password" className="font-semibold text-brand-600 hover:underline">
          Request a new link
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormInput
          label="New password"
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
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
          placeholder="Re-enter your new password"
          autoComplete="new-password"
        />
        <Button type="submit" loading={submitting} className="w-full">
          Reset Password
        </Button>
      </form>
    </AuthCard>
  );
}