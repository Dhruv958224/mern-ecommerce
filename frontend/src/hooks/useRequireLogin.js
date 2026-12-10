import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuth from './useAuth';

export default function useRequireLogin() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  return useCallback(
    (message = 'Please log in to continue') => {
      if (user) return true;
      toast(message, { icon: '🔒' });
      navigate('/login', { state: { from: location } });
      return false;
    },
    [user, navigate, location]
  );
}