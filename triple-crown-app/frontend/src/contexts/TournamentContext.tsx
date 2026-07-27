'use client';

import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Event, Tournament } from '@/types';
import api from '@/services/api';
import { useAuth } from '@/hooks/useAuth';

interface TournamentContextValue {
  tournament: Tournament | null;
  events: Event[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const TournamentContext = createContext<TournamentContextValue | undefined>(undefined);

export function TournamentProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { tournament: t, events: e } = await api.getActiveTournament();
      setTournament(t);
      setEvents(e);
    } catch (err: unknown) {
      // 404 just means no active tournament yet; treat as empty state, not an error.
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 404) {
        setTournament(null);
        setEvents([]);
      } else {
        setError((err as Error).message ?? 'Failed to load tournament');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setTournament(null);
      setEvents([]);
      return;
    }
    void load();
  }, [authLoading, isAuthenticated, load]);

  const value = useMemo<TournamentContextValue>(
    () => ({ tournament, events, loading, error, refresh: load }),
    [tournament, events, loading, error, load]
  );

  return <TournamentContext.Provider value={value}>{children}</TournamentContext.Provider>;
}

export function useTournament(): TournamentContextValue {
  const ctx = useContext(TournamentContext);
  if (!ctx) throw new Error('useTournament must be used within TournamentProvider');
  return ctx;
}
