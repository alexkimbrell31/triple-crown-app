'use client';

import React, { createContext, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User } from '@/types';
import api from '@/services/api';
import { useAuth } from '@/hooks/useAuth';
import { useTournament } from '@/contexts/TournamentContext';

export interface RosterContextValue {
  /** All registered users (superadmin uses this for roster picking). */
  users: User[] | null;
  /**
   * Users on the current tournament's roster. Falls back to `users` when the tournament
   * hasn't set an explicit roster yet (empty roster array) so existing dev flows keep working.
   */
  rosterUsers: User[] | null;
  /** Roster user ids as returned by the server (empty array when unset). */
  rosterIds: string[];
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  refreshRoster: () => Promise<void>;
  getUserById: (id: string) => User | undefined;
}

export const RosterContext = createContext<RosterContextValue | undefined>(undefined);

export function RosterProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const { tournament } = useTournament();
  const tournamentId = tournament?.id;

  const [users, setUsers] = useState<User[] | null>(null);
  const [rosterIds, setRosterIds] = useState<string[]>([]);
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

  const fetchRoster = useCallback(async () => {
    if (!tournamentId) {
      setRosterIds([]);
      return;
    }
    try {
      const ids = await api.getRoster(tournamentId);
      setRosterIds(ids);
    } catch (err) {
      // Roster read is public but the tournament may not exist yet in fresh dev DBs.
      setRosterIds([]);
      console.warn('[RosterContext] failed to load roster', err);
    }
  }, [tournamentId]);

  // Lazily fetch on first consumer mount, once we know the user is authenticated.
  useEffect(() => {
    if (!isAuthenticated) {
      // Reset on logout so a subsequent login re-fetches.
      hasFetchedRef.current = false;
      setUsers(null);
      setRosterIds([]);
      setError(null);
      return;
    }
    if (hasFetchedRef.current) return;
    void fetch();
  }, [isAuthenticated, fetch]);

  useEffect(() => {
    if (!isAuthenticated) return;
    void fetchRoster();
  }, [isAuthenticated, fetchRoster]);

  const getUserById = useCallback(
    (id: string) => users?.find(u => u.id === id),
    [users]
  );

  const rosterUsers = useMemo(() => {
    if (!users) return null;
    if (rosterIds.length === 0) return users; // graceful fallback for unseeded rosters
    const idSet = new Set(rosterIds);
    return users.filter(u => idSet.has(u.id));
  }, [users, rosterIds]);

  return (
    <RosterContext.Provider
      value={{
        users,
        rosterUsers,
        rosterIds,
        loading,
        error,
        refresh: fetch,
        refreshRoster: fetchRoster,
        getUserById,
      }}
    >
      {children}
    </RosterContext.Provider>
  );
}
