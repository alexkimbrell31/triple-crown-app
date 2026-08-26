'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import api from '@/services/api';

export type HoleSyncStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

export interface UseHoleScoreSyncParams {
  tournamentId: string | null;
  eventId: string | null;
  /** All players whose scores may be enqueued through this hook. */
  playerIds: string[];
  /** Debounce delay per (player, hole) in ms. Defaults to 600. */
  debounceMs?: number;
  /** Max retry attempts on transient failures. Defaults to 3. */
  maxRetries?: number;
}

interface QueuedWrite {
  strokes: number | null; // null means delete
  attempt: number;
  timerId: ReturnType<typeof setTimeout> | null;
}

/** Per-hole status keyed by 1-based hole number. */
export type PlayerHoleStatuses = Record<number, HoleSyncStatus>;

export interface UseHoleScoreSyncResult {
  /** Nested status map: statuses[playerId][holeNumber]. */
  statuses: Record<string, PlayerHoleStatuses>;
  /** Enqueue a hole write for a specific player. `strokes === null` deletes the hole. */
  enqueue: (playerId: string, holeNumber: number, strokes: number | null) => void;
  /** Manually retry errored holes. Pass a playerId to filter; otherwise retries all. */
  retryErrored: (playerId?: string) => void;
  /** True when every recorded status across all players is `saved` or `idle`. */
  isFullySynced: boolean;
  /** Referentially-stable per-player selector for drilling into row components. */
  getPlayerStatuses: (playerId: string) => PlayerHoleStatuses;
}

const keyOf = (playerId: string, holeNumber: number) => `${playerId}:${holeNumber}`;
const parseKey = (key: string): { playerId: string; holeNumber: number } => {
  const idx = key.lastIndexOf(':');
  return {
    playerId: key.slice(0, idx),
    holeNumber: Number(key.slice(idx + 1)),
  };
};

export function useHoleScoreSync(params: UseHoleScoreSyncParams): UseHoleScoreSyncResult {
  const {
    tournamentId,
    eventId,
    playerIds,
    debounceMs = 600,
    maxRetries = 3,
  } = params;

  const [statuses, setStatuses] = useState<Record<string, PlayerHoleStatuses>>({});
  const queuesRef = useRef<Map<string, QueuedWrite>>(new Map());

  // Track the current player set for cleanup/validation without triggering re-renders.
  const playerIdsRef = useRef<Set<string>>(new Set(playerIds));
  useEffect(() => {
    playerIdsRef.current = new Set(playerIds);
  });

  const setStatus = useCallback((playerId: string, hole: number, status: HoleSyncStatus) => {
    setStatuses(prev => {
      const prevPlayer = prev[playerId] ?? {};
      if (prevPlayer[hole] === status) return prev;
      return {
        ...prev,
        [playerId]: { ...prevPlayer, [hole]: status },
      };
    });
  }, []);

  const flush = useCallback(
    async (playerId: string, holeNumber: number) => {
      if (!tournamentId || !eventId) return;
      const key = keyOf(playerId, holeNumber);

      // If the player was removed since enqueue, abandon.
      if (!playerIdsRef.current.has(playerId)) {
        const q = queuesRef.current.get(key);
        if (q?.timerId) clearTimeout(q.timerId);
        queuesRef.current.delete(key);
        return;
      }

      const queue = queuesRef.current.get(key);
      if (!queue) return;

      setStatus(playerId, holeNumber, 'saving');
      const { strokes } = queue;

      try {
        if (strokes === null) {
          await api.deleteHoleScore({ tournamentId, eventId, playerId, holeNumber });
        } else {
          await api.upsertHoleScore({ tournamentId, eventId, playerId, holeNumber, strokes });
        }
        // Only clear if no newer write was enqueued in the meantime.
        const latest = queuesRef.current.get(key);
        if (latest === queue) {
          queuesRef.current.delete(key);
          setStatus(playerId, holeNumber, 'saved');
        }
      } catch {
        const current = queuesRef.current.get(key);
        if (!current) return; // superseded
        const nextAttempt = current.attempt + 1;
        if (nextAttempt >= maxRetries) {
          current.attempt = nextAttempt;
          setStatus(playerId, holeNumber, 'error');
          return;
        }
        // Exponential backoff: 500ms, 1s, 2s …
        const backoff = 500 * 2 ** current.attempt;
        current.attempt = nextAttempt;
        current.timerId = setTimeout(() => void flush(playerId, holeNumber), backoff);
        setStatus(playerId, holeNumber, 'pending');
      }
    },
    [tournamentId, eventId, maxRetries, setStatus]
  );

  const enqueue = useCallback(
    (playerId: string, holeNumber: number, strokes: number | null) => {
      // Defensive: ignore writes for players not in the current set.
      if (!playerIdsRef.current.has(playerId)) return;

      const key = keyOf(playerId, holeNumber);
      const existing = queuesRef.current.get(key);
      if (existing?.timerId) clearTimeout(existing.timerId);

      const entry: QueuedWrite = {
        strokes,
        attempt: 0,
        timerId: setTimeout(() => void flush(playerId, holeNumber), debounceMs),
      };
      queuesRef.current.set(key, entry);
      setStatus(playerId, holeNumber, 'pending');
    },
    [debounceMs, flush, setStatus]
  );

  const retryErrored = useCallback(
    (playerId?: string) => {
      for (const [key, queue] of queuesRef.current.entries()) {
        const { playerId: qPlayerId, holeNumber } = parseKey(key);
        if (playerId && qPlayerId !== playerId) continue;
        if (statuses[qPlayerId]?.[holeNumber] !== 'error') continue;
        if (queue.timerId) clearTimeout(queue.timerId);
        queue.attempt = 0;
        queue.timerId = setTimeout(() => void flush(qPlayerId, holeNumber), 0);
        setStatus(qPlayerId, holeNumber, 'pending');
      }
    },
    [flush, setStatus, statuses]
  );

  // Handle playerIds membership changes: clean up any removed players.
  // We key the effect on a stable sorted-join to avoid re-firing when the caller
  // passes a fresh array with identical contents.
  const playerIdsKey = useMemo(() => [...playerIds].sort().join('|'), [playerIds]);
  useEffect(() => {
    const active = new Set(playerIds);

    // Cancel + drop queued writes for players no longer present.
    for (const [key, queue] of Array.from(queuesRef.current.entries())) {
      const { playerId } = parseKey(key);
      if (!active.has(playerId)) {
        if (queue.timerId) clearTimeout(queue.timerId);
        queuesRef.current.delete(key);
      }
    }

    // Drop status entries for removed players.
    setStatuses(prev => {
      let changed = false;
      const next: Record<string, PlayerHoleStatuses> = {};
      for (const [pid, holes] of Object.entries(prev)) {
        if (active.has(pid)) {
          next[pid] = holes;
        } else {
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerIdsKey]);

  // Reset queues when tournament/event identity changes.
  useEffect(() => {
    return () => {
      for (const queue of queuesRef.current.values()) {
        if (queue.timerId) clearTimeout(queue.timerId);
      }
      queuesRef.current.clear();
    };
  }, [tournamentId, eventId]);

  // Cleanup timers on unmount.
  useEffect(() => {
    return () => {
      for (const queue of queuesRef.current.values()) {
        if (queue.timerId) clearTimeout(queue.timerId);
      }
      queuesRef.current.clear();
    };
  }, []);

  const isFullySynced = useMemo(() => {
    for (const holes of Object.values(statuses)) {
      for (const s of Object.values(holes)) {
        if (s !== 'saved' && s !== 'idle') return false;
      }
    }
    return true;
  }, [statuses]);

  const getPlayerStatuses = useCallback(
    (playerId: string): PlayerHoleStatuses => statuses[playerId] ?? {},
    [statuses]
  );

  return { statuses, enqueue, retryErrored, isFullySynced, getPlayerStatuses };
}
