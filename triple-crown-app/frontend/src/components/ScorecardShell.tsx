'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, CircularProgress } from '@mui/material';
import MultiPlayerHoleView from './MultiPlayerHoleView';
import HoleFooterNav, { HoleIndicator } from './HoleFooterNav';
import HoleRangeSummary from './HoleRangeSummary';
import FullRoundSummary from './FullRoundSummary';
import { buildTabs } from './scorecardTabs';
import { Event, Round } from '@/types';
import api from '@/services/api';
import { HoleSyncStatus, useHoleScoreSync } from '@/hooks/useHoleScoreSync';
import { readCachedRound, writeCachedRound } from '@/services/roundCache';

interface ScorecardShellProps {
  /** Event context from the active tournament. If null, no persistence — offline mode. */
  event: Event | null;
  /** Ordered list of players being scored. */
  players: { id: string; name: string }[];
  /** Per-hole pars. Length determines total hole count for this round; may be non-18. */
  pars: number[];
}

function emptyScores(size: number): (number | null)[] {
  return Array(size).fill(null);
}

export default function ScorecardShell({ event, players, pars }: ScorecardShellProps) {
  const [scoresByPlayer, setScoresByPlayer] = useState<Record<string, (number | null)[]>>({});
  const [activeTab, setActiveTab] = useState(0);
  const [hydrating, setHydrating] = useState(false);
  const [hydrateError, setHydrateError] = useState<string | null>(null);
  const hydratedKeyRef = useRef<string | null>(null);

  const tournamentId = event?.tournamentId ?? null;
  const eventId = event?.id ?? null;
  const numHoles = pars.length > 0 ? pars.length : 18;

  const tabs = useMemo(() => buildTabs(numHoles), [numHoles]);
  const currentTab = tabs[activeTab];

  // Stable id list for hook and dependency arrays.
  const playerIds = useMemo(() => players.map(p => p.id), [players]);
  const playerIdsKey = useMemo(() => playerIds.join(','), [playerIds]);

  const canPersist = Boolean(tournamentId && eventId && playerIds.length > 0);

  const { statuses, enqueue, retryErrored, getPlayerStatuses } = useHoleScoreSync({
    tournamentId,
    eventId,
    playerIds,
  });

  /**
   * Merges a fetched server round for a single player with any locally-cached values whose
   * sync was still outstanding, and re-enqueues those pending holes.
   */
  const applyPlayerRound = useCallback(
    (playerId: string, round: Round): (number | null)[] => {
      if (!tournamentId || !eventId) return emptyScores(numHoles);

      const next: (number | null)[] = emptyScores(numHoles);
      for (const hole of round.holes) {
        const idx = hole.holeNumber - 1;
        if (idx >= 0 && idx < numHoles) next[idx] = hole.strokes;
      }

      const cached = readCachedRound(tournamentId, eventId, playerId);
      if (cached) {
        for (const holeNumber of cached.pendingHoles) {
          const idx = holeNumber - 1;
          if (idx < 0 || idx >= numHoles) continue;
          const localValue = cached.scores[idx];
          next[idx] = localValue;
          enqueue(playerId, holeNumber, localValue);
        }
      }

      return next;
    },
    [tournamentId, eventId, enqueue, numHoles]
  );

  // Hydrate all players' scores from the server whenever the (event, players) key changes.
  useEffect(() => {
    if (!canPersist || !tournamentId || !eventId) return;
    const key = `${tournamentId}:${eventId}:${playerIdsKey}`;
    if (hydratedKeyRef.current === key) return;
    hydratedKeyRef.current = key;

    let cancelled = false;
    setHydrating(true);
    setHydrateError(null);

    (async () => {
      try {
        const results = await Promise.all(
          playerIds.map(pid =>
            api
              .getRound({ tournamentId, eventId, playerId: pid })
              .then(round => ({ pid, round }))
          )
        );
        if (cancelled) return;
        const next: Record<string, (number | null)[]> = {};
        for (const { pid, round } of results) {
          next[pid] = applyPlayerRound(pid, round);
        }
        setScoresByPlayer(next);
      } catch (err) {
        if (cancelled) return;
        setHydrateError((err as Error).message ?? 'Failed to load round');
      } finally {
        if (!cancelled) setHydrating(false);
      }
    })();

    return () => {
      cancelled = true;
      if (hydratedKeyRef.current === key) {
        hydratedKeyRef.current = null;
      }
    };
  }, [canPersist, tournamentId, eventId, playerIdsKey, playerIds, applyPlayerRound]);

  // Mirror in-progress round to localStorage per player so refresh doesn't lose taps.
  useEffect(() => {
    if (!canPersist || !tournamentId || !eventId) return;
    for (const pid of playerIds) {
      const pScores = scoresByPlayer[pid];
      if (!pScores) continue;
      const pStatuses = statuses[pid] ?? {};
      const pendingHoles: number[] = [];
      for (const [holeKey, status] of Object.entries(pStatuses)) {
        if (status === 'pending' || status === 'saving' || status === 'error') {
          pendingHoles.push(Number(holeKey));
        }
      }
      writeCachedRound(tournamentId, eventId, pid, { scores: pScores, pendingHoles });
    }
  }, [scoresByPlayer, statuses, canPersist, tournamentId, eventId, playerIds]);

  // On regaining focus, refetch server rounds and reconcile with local state.
  useEffect(() => {
    if (!canPersist || !tournamentId || !eventId) return;
    if (typeof window === 'undefined') return;

    const onFocus = async () => {
      try {
        const results = await Promise.all(
          playerIds.map(pid =>
            api
              .getRound({ tournamentId, eventId, playerId: pid })
              .then(round => ({ pid, round }))
          )
        );
        setScoresByPlayer(prev => {
          const next = { ...prev };
          for (const { pid, round } of results) {
            next[pid] = applyPlayerRound(pid, round);
          }
          return next;
        });
      } catch {
        // Silent — leave whatever we have.
      }
    };

    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [canPersist, tournamentId, eventId, playerIds, applyPlayerRound]);

  const holeIndex = currentTab?.kind === 'hole' ? currentTab.holeNumber - 1 : null;
  const currentHoleNumber = holeIndex !== null ? holeIndex + 1 : null;

  const bumpScore = useCallback(
    (playerId: string, delta: 1 | -1) => {
      if (holeIndex === null) return;
      setScoresByPlayer(prev => {
        const current = prev[playerId] ?? emptyScores(numHoles);
        const nextArr = [...current];
        const value = nextArr[holeIndex];

        if (delta === 1) {
          const newValue = (value ?? 0) + 1;
          nextArr[holeIndex] = newValue;
          if (canPersist) enqueue(playerId, holeIndex + 1, newValue);
        } else {
          if (value === null) return prev;
          if (value <= 1) {
            nextArr[holeIndex] = null;
            if (canPersist) enqueue(playerId, holeIndex + 1, null);
          } else {
            nextArr[holeIndex] = value - 1;
            if (canPersist) enqueue(playerId, holeIndex + 1, value - 1);
          }
        }

        return { ...prev, [playerId]: nextArr };
      });
    },
    [holeIndex, enqueue, canPersist, numHoles]
  );

  const handleIncrement = useCallback((playerId: string) => bumpScore(playerId, 1), [bumpScore]);
  const handleDecrement = useCallback((playerId: string) => bumpScore(playerId, -1), [bumpScore]);
  const handleRetry = useCallback(
    (playerId: string) => retryErrored(playerId),
    [retryErrored]
  );

  const handleTabChange = useCallback((tab: number) => {
    setActiveTab(tab);
  }, []);

  // Aggregate per-hole indicators for the footer nav.
  const holeIndicators = useMemo<HoleIndicator[]>(() => {
    const result: HoleIndicator[] = [];
    for (let idx = 0; idx < numHoles; idx++) {
      const hole = idx + 1;
      let anyError = false;
      let anyPending = false;
      let scoredCount = 0;

      for (const pid of playerIds) {
        const s = statuses[pid]?.[hole];
        if (s === 'error') anyError = true;
        else if (s === 'pending' || s === 'saving') anyPending = true;

        const scoreVal = scoresByPlayer[pid]?.[idx];
        if (scoreVal !== null && scoreVal !== undefined) scoredCount++;
      }

      if (anyError) result.push('error');
      else if (anyPending) result.push('pending');
      else if (playerIds.length > 0 && scoredCount === playerIds.length) result.push('saved');
      else if (scoredCount > 0) result.push('partial');
      else result.push('empty');
    }
    return result;
  }, [playerIds, statuses, scoresByPlayer, numHoles]);

  const rowsForHole = useMemo(() => {
    if (currentHoleNumber === null) return [];
    const idx = currentHoleNumber - 1;
    return players.map(p => {
      const pScores = scoresByPlayer[p.id];
      const score = pScores ? pScores[idx] : null;

      // Running total-to-par across all played holes so far (used for "-1 (15)" style label).
      let strokesSoFar = 0;
      let parSoFar = 0;
      if (pScores) {
        for (let i = 0; i < numHoles; i++) {
          const v = pScores[i];
          if (v !== null && v !== undefined) {
            strokesSoFar += v;
            parSoFar += pars[i] ?? 0;
          }
        }
      }
      const toPar = strokesSoFar - parSoFar;

      const syncStatus: HoleSyncStatus | undefined = getPlayerStatuses(p.id)[currentHoleNumber];

      return {
        id: p.id,
        name: p.name,
        score,
        strokesSoFar,
        toPar,
        syncStatus: canPersist ? syncStatus : undefined,
      };
    });
  }, [currentHoleNumber, players, scoresByPlayer, pars, getPlayerStatuses, canPersist, numHoles]);

  const renderContent = () => {
    if (currentTab?.kind === 'front9') {
      return (
        <HoleRangeSummary
          title="Front Nine Summary"
          pars={pars.slice(0, 9)}
          startHole={1}
          players={players}
          scoresByPlayer={scoresByPlayer}
        />
      );
    }
    if (currentTab?.kind === 'back9') {
      return (
        <HoleRangeSummary
          title="Back Nine Summary"
          pars={pars.slice(9, 18)}
          startHole={10}
          players={players}
          scoresByPlayer={scoresByPlayer}
        />
      );
    }
    if (currentTab?.kind === 'full') {
      return <FullRoundSummary pars={pars} players={players} scoresByPlayer={scoresByPlayer} />;
    }
    if (holeIndex !== null && currentHoleNumber !== null) {
      return (
        <MultiPlayerHoleView
          holeNumber={currentHoleNumber}
          par={pars[holeIndex]}
          rows={rowsForHole}
          onIncrement={handleIncrement}
          onDecrement={handleDecrement}
          onRetry={handleRetry}
        />
      );
    }
    return null;
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: 'calc(100vh - 64px)',
        pb: '64px',
      }}
    >
      {hydrateError && (
        <Alert severity="warning" sx={{ mx: 2, mt: 2 }}>
          Couldn&apos;t load saved scores: {hydrateError}
        </Alert>
      )}

      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {hydrating ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
            <CircularProgress size={32} />
          </Box>
        ) : (
          renderContent()
        )}
      </Box>

      <HoleFooterNav
        activeTab={activeTab}
        holeIndicators={holeIndicators}
        tabs={tabs}
        onTabChange={handleTabChange}
      />
    </Box>
  );
}
