import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/authApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Verify current session with backend on initial mount
  const refreshUser = useCallback(async () => {
    try {
      const data = await authApi.getMe();
      if (data?.authenticated && data?.user) {
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password) => {
    setError(null);
    const data = await authApi.login({ email, password });
    if (data?.user) {
      setUser(data.user);
    }
    return data;
  };

  const register = async (name, email, password) => {
    setError(null);
    const data = await authApi.register({ name, email, password });
    if (data?.user && !data?.requiresVerification) {
      setUser(data.user);
    }
    return data;
  };

  const verifyEmail = async (token) => {
    setError(null);
    const data = await authApi.verifyEmail(token);
    if (data?.user) {
      setUser(data.user);
    }
    return data;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Proceed to clear client state regardless of network response
    } finally {
      setUser(null);
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    error,
    login,
    register,
    verifyEmail,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
