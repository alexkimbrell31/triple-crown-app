'use client';

import React, { createContext, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { User } from '@/types';
import api from '@/services/api';
import { useAuth } from '@/hooks/useAuth';

export interface RosterContextValue {
  users: User[] | null;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  getUserById: (id: string) => User | undefined;
}

export const RosterContext = createContext<RosterContextValue | undefined>(undefined);

export function RosterProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [users, setUsers] = useState<User[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const inflightRef = useRef<Promise<void> | null>(null);
  const hasFetchedRef = useRef(false);

  const fetch = useCallback(async () => {
    // Dedupe concurrent callers — return the in-flight promise if one exists.
    if (inflightRef.current) {
      return inflightRef.current;
    }

    setLoading(true);
    setError(null);

    const promise = (async () => {
      try {
        const list = await api.listUsers();
        setUsers(list);
        hasFetchedRef.current = true;
      } catch (err) {
        setError(err as Error);
      } finally {
        setLoading(false);
        inflightRef.current = null;
      }
    })();

    inflightRef.current = promise;
    return promise;
  }, []);

  // Lazily fetch on first consumer mount, once we know the user is authenticated.
  useEffect(() => {
    if (!isAuthenticated) {
      // Reset on logout so a subsequent login re-fetches.
      hasFetchedRef.current = false;
      setUsers(null);
      setError(null);
      return;
    }
    if (hasFetchedRef.current) return;
    void fetch();
  }, [isAuthenticated, fetch]);

  const getUserById = useCallback(
    (id: string) => users?.find(u => u.id === id),
    [users]
  );

  return (
    <RosterContext.Provider
      value={{
        users,
        loading,
        error,
        refresh: fetch,
        getUserById,
      }}
    >
      {children}
    </RosterContext.Provider>
  );
}
