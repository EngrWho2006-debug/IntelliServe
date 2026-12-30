import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import apiClient, { TOKEN_STORAGE_KEY, getApiErrorMessage } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;

    async function hydrateUser() {
      const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!storedToken) {
        if (active) setLoading(false);
        return;
      }

      try {
        const { data } = await apiClient.get('/api/auth/me');
        if (active) {
          setUser(data);
          setToken(storedToken);
        }
      } catch (err) {
        // Clear invalid/expired token on 401
        if (active) {
          if (err?.response?.status === 401) {
            clearSession();
          } else {
            // Keep token if backend is temporarily unreachable
            clearSession();
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    hydrateUser();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async (email, password) => {
    try {
      const { data } = await apiClient.post('/api/auth/login', { email, password });
      localStorage.setItem(TOKEN_STORAGE_KEY, data.access_token);
      setToken(data.access_token);
      setUser(data.user);
      return data.user;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Invalid email or password.'));
    }
  }, []);

  const register = useCallback(async (fullName, email, password, role = 'analyst') => {
    try {
      const { data } = await apiClient.post('/api/auth/register', {
        full_name: fullName,
        email,
        password,
        role,
      });
      localStorage.setItem(TOKEN_STORAGE_KEY, data.access_token);
      setToken(data.access_token);
      setUser(data.user);
      return data.user;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Registration failed.'));
    }
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
