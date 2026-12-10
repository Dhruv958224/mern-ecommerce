import { useEffect, useState } from 'react';
import { Mail, Clock, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import contactService from '../services/contactService';
import FormInput from '../components/common/FormInput';
import Button from '../components/common/Button';
import { validateName, validateEmail, hasErrors } from '../utils/validators';

const INFO = [
  { icon: Mail, title: 'Email', text: 'support@shopsphere.com' },
  { icon: Clock, title: 'Support hours', text: 'Mon to Sat, 9 AM to 6 PM' },
  { icon: MapPin, title: 'Address', text: 'New Delhi, India' },
];

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Contact Us | ShopSphere';
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {
      name: validateName(form.name),
      email: validateEmail(form.email),
      subject: form.subject.trim() ? '' : 'Subject is required',
      message:
        form.message.trim().length < 10 ? 'Message must be at least 10 characters' : '',
    };
    setErrors(newErrors);
    if (hasErrors(newErrors)) return;

    setSubmitting(true);
    try {
      const res = await contactService.send({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      toast.success(res.message);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Contact us</h1>
        <p className="mt-3 text-gray-600">Questions about an order or a product? Send us a message.</p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_20rem]">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-2xl bg-white p-6 ring-1 ring-gray-200"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput label="Name" name="name" value={form.name} onChange={handleChange} error={errors.name} autoComplete="name" />
            <FormInput label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} autoComplete="email" />
          </div>
          <FormInput label="Subject" name="subject" value={form.subject} onChange={handleChange} error={errors.subject} />

          <div>
            <label htmlFor="message" className="mb-1.5 block text-sm font-medium text-gray-700">
              Message
            </label>
            <textarea
              id="message"
              name="message"
              rows={5}
              maxLength={2000}
              value={form.message}
              onChange={handleChange}
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none focus:ring-2 ${
                errors.message
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                  : 'border-gray-300 focus:border-brand-500 focus:ring-brand-100'
              }`}
            />
            {errors.message && <p className="mt-1 text-xs text-red-600">{errors.message}</p>}
          </div>

          <Button type="submit" loading={submitting}>
            Send message
          </Button>
        </form>

        <div className="space-y-4">
          {INFO.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-3 rounded-2xl bg-white p-5 ring-1 ring-gray-200">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                <Icon size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-sm text-gray-600">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}