export const validateName = (name) => {
  if (!name.trim()) return 'Name is required';
  if (name.trim().length > 50) return 'Name cannot exceed 50 characters';
  return '';
};

export const validateEmail = (email) => {
  if (!email.trim()) return 'Email is required';
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Please enter a valid email';
  return '';
};

export const validatePassword = (password) => {
  if (!password) return 'Password is required';
  if (password.length < 8 || password.length > 72) return 'Password must be 8 to 72 characters';
  if (!/[A-Za-z]/.test(password)) return 'Password must contain at least one letter';
  if (!/\d/.test(password)) return 'Password must contain at least one number';
  return '';
};

export const validateConfirmPassword = (password, confirm) => {
  if (!confirm) return 'Please confirm your password';
  if (password !== confirm) return 'Passwords do not match';
  return '';
};

// Returns true if no field has an error
export const hasErrors = (errors) => Object.values(errors).some(Boolean);


export const validateRequired = (value, label, max = 120) => {
  const v = String(value).trim();
  if (!v) return `${label} is required`;
  if (v.length > max) return `${label} cannot exceed ${max} characters`;
  return '';
};

export const validatePhone = (phone) =>
  /^[6-9]\d{9}$/.test(phone.trim()) ? '' : 'Enter a valid 10-digit mobile number';

export const validatePincode = (code) =>
  /^[1-9]\d{5}$/.test(code.trim()) ? '' : 'Enter a valid 6-digit PIN code';