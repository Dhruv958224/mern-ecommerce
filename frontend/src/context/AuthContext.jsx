import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import authService from '../services/authService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true until the first /me check finishes

  // Restore the session from the HTTP-only cookie
  useEffect(() => {
    let active = true;
    authService
      .getMe()
      .then((data) => active && setUser(data.user))
      .catch(() => active && setUser(null)) // 401 = guest, not an error
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (details) => {
    const data = await authService.register(details);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const forgotPassword = useCallback((email) => authService.forgotPassword(email), []);

  // The backend logs the user in after a successful reset
  const resetPassword = useCallback(async (token, password) => {
    const data = await authService.resetPassword(token, password);
    setUser(data.user);
    return data;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
      forgotPassword,
      resetPassword,
      setUser,
    }),
    [user, loading, login, register, logout, forgotPassword, resetPassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}