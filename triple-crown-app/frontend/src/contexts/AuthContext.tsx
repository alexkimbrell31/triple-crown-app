'use client';

import React, { createContext, useState, useEffect, useRef, ReactNode } from 'react';
import { User } from '@/types';
import api from '@/services/api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  isAuthenticated: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const initializationDone = useRef(false);
  const userRef = useRef<User | null>(null);

  // Keep ref in sync with state
  userRef.current = user;

  useEffect(() => {
    // Prevent multiple initialization runs
    if (initializationDone.current) {
      return;
    }
    initializationDone.current = true;

    // Register logout callback with API client for when token refresh fails
    const handleRefreshFailure = () => {
      // Only redirect if we were previously authenticated
      // This prevents redirect loops on initial app load with no tokens
      if (userRef.current !== null) {
        setUser(null);
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
      }
    };

    api.setOnLogout(handleRefreshFailure);

    const loadUser = async () => {
      try {
        const currentUser = await api.getCurrentUser();
        setUser(currentUser);
      } catch {
        // It's normal to fail auth check if user isn't logged in
        // Don't treat this as an error on initial load
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  const login = async (email: string, password: string) => {
    const response = await api.login(email, password);
    setUser(response.user);
  };

  const signup = async (email: string, password: string, name: string) => {
    const response = await api.signup(email, password, name);
    setUser(response.user);
  };

  const logout = async () => {
    await api.logout();
    setUser(null);
  };

  const refreshUser = async () => {
    const currentUser = await api.getCurrentUser();
    setUser(currentUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        signup,
        logout,
        refreshUser,
        isAuthenticated: user !== null,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
