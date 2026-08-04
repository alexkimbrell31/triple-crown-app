'use client';

import { useMemo } from 'react';
import { Event } from '@/types';
import { useTournament } from '@/contexts/TournamentContext';
import {
  discGolfPars as fallbackDiscGolfPars,
  golfPars as fallbackGolfPars,
  puttPuttPars as fallbackPuttPuttPars,
} from '@/data/parArrays';

type EventType = Event['type'];

const FALLBACK_PARS: Record<EventType, number[]> = {
  golf: fallbackGolfPars,
  'disc-golf': fallbackDiscGolfPars,
  'putt-putt': fallbackPuttPuttPars,
};

export interface UseCurrentEventResult {
  event: Event | null;
  holePars: number[];
  loading: boolean;
  /**
   * True when the backend didn't return an event of this type (no active tournament or unseeded).
   * The hook falls back to the local par arrays in that case.
   */
  usingFallback: boolean;
}

/**
 * Resolves the current event of a given type from the active tournament in context. Returns
 * fallback par arrays if the tournament / event isn't available, so scorecard pages stay
 * functional even before the backend is seeded.
 */
export function useCurrentEvent(type: EventType): UseCurrentEventResult {
  const { events, loading } = useTournament();

  return useMemo(() => {
    const event = events.find(e => e.type === type) ?? null;
    // Fall back to local par arrays only when there's no backend event of this type.
    // A live event with a non-18 hole count (e.g. a 21-hole disc golf course) is still valid.
    const usingFallback = !event || event.holePars.length === 0;
    const holePars = usingFallback ? FALLBACK_PARS[type] : event!.holePars;
    return { event, holePars, loading, usingFallback };
  }, [events, loading, type]);
}
