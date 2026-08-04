'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import AdminShell from '@/components/AdminShell';
import { useRoster } from '@/hooks/useRoster';
import { useTournament } from '@/contexts/TournamentContext';
import api from '@/services/api';
import { Event, MatchupFormat, TeamWithMembers, User } from '@/types';

interface MatchupDraft {
  matchupNumber: number;
  format: MatchupFormat;
  teamAPlayerIds: string[];
  teamBPlayerIds: string[];
}

const SPORT_SPEC: Record<Event['type'], { count: number; format: MatchupFormat; playersPerSide: number }> = {
  golf: { count: 3, format: '2v2-best-ball', playersPerSide: 2 },
  'disc-golf': { count: 3, format: '2v2-best-ball', playersPerSide: 2 },
  'putt-putt': { count: 6, format: '1v1', playersPerSide: 1 },
};

const SPORT_LABEL: Record<Event['type'], string> = {
  golf: 'Golf',
  'disc-golf': 'Disc Golf',
  'putt-putt': 'Putt-Putt',
};

function emptyDraftsForEvent(event: Event): MatchupDraft[] {
  const spec = SPORT_SPEC[event.type];
  return Array.from({ length: spec.count }, (_, i) => ({
    matchupNumber: i + 1,
    format: spec.format,
    teamAPlayerIds: Array(spec.playersPerSide).fill(''),
    teamBPlayerIds: Array(spec.playersPerSide).fill(''),
  }));
}

export default function AdminMatchupsPage() {
  const { tournament, events, loading: tournamentLoading } = useTournament();
  const { rosterUsers } = useRoster();
  const [teams, setTeams] = useState<TeamWithMembers[]>([]);
  const [teamsLoading, setTeamsLoading] = useState(true);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [draftsByEvent, setDraftsByEvent] = useState<Record<string, MatchupDraft[]>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!tournament) return;
    (async () => {
      try {
        const t = await api.getTeams(tournament.id);
        setTeams(t);
      } finally {
        setTeamsLoading(false);
      }
    })();
  }, [tournament]);

  const orderedEvents = useMemo(
    () => [...events].sort((a, b) => a.order - b.order),
    [events]
  );

  useEffect(() => {
    if (!selectedEventId && orderedEvents[0]) {
      setSelectedEventId(orderedEvents[0].id);
    }
  }, [selectedEventId, orderedEvents]);

  useEffect(() => {
    if (!tournament || !selectedEventId) return;
    if (draftsByEvent[selectedEventId]) return;
    const event = orderedEvents.find(e => e.id === selectedEventId);
    if (!event) return;
    (async () => {
      try {
        const existing = await api.getMatchups(tournament.id, event.id);
        if (existing.length > 0) {
          setDraftsByEvent(prev => ({
            ...prev,
            [event.id]: existing.map(m => ({
              matchupNumber: m.matchupNumber,
              format: m.format,
              teamAPlayerIds: m.teamAPlayerIds,
              teamBPlayerIds: m.teamBPlayerIds,
            })),
          }));
        } else {
          setDraftsByEvent(prev => ({ ...prev, [event.id]: emptyDraftsForEvent(event) }));
        }
      } catch {
        setDraftsByEvent(prev => ({ ...prev, [event.id]: emptyDraftsForEvent(event) }));
      }
    })();
  }, [tournament, selectedEventId, orderedEvents, draftsByEvent]);

  const usersById = useMemo(() => {
    const map = new Map<string, User>();
    (rosterUsers ?? []).forEach(u => map.set(u.id, u));
    return map;
  }, [rosterUsers]);

  const [teamA, teamB] = teams;

  const teamAMembers = useMemo(
    () => (teamA ? teamA.memberIds.map(id => usersById.get(id)).filter((u): u is User => Boolean(u)) : []),
    [teamA, usersById]
  );
  const teamBMembers = useMemo(
    () => (teamB ? teamB.memberIds.map(id => usersById.get(id)).filter((u): u is User => Boolean(u)) : []),
    [teamB, usersById]
  );

  const selectedEvent = orderedEvents.find(e => e.id === selectedEventId) ?? null;
  const drafts = selectedEventId ? draftsByEvent[selectedEventId] ?? [] : [];

  const updateSlot = (
    matchupIdx: number,
    side: 'A' | 'B',
    slotIdx: number,
    userId: string
  ) => {
    if (!selectedEventId) return;
    setDraftsByEvent(prev => {
      const next = { ...prev };
      const list = [...(next[selectedEventId] ?? [])];
      const target = { ...list[matchupIdx] };
      const key = side === 'A' ? 'teamAPlayerIds' : 'teamBPlayerIds';
      const arr = [...target[key]];
      arr[slotIdx] = userId;
      target[key] = arr;
      list[matchupIdx] = target;
      next[selectedEventId] = list;
      return next;
    });
  };

  const validate = (list: MatchupDraft[]): string | null => {
    const seenA = new Set<string>();
    const seenB = new Set<string>();
    for (const m of list) {
      for (const uid of m.teamAPlayerIds) {
        if (!uid) return `Matchup ${m.matchupNumber}: pick a Team A player for every slot.`;
        if (seenA.has(uid)) {
          return `A Team A player is used in more than one matchup.`;
        }
        seenA.add(uid);
      }
      for (const uid of m.teamBPlayerIds) {
        if (!uid) return `Matchup ${m.matchupNumber}: pick a Team B player for every slot.`;
        if (seenB.has(uid)) {
          return `A Team B player is used in more than one matchup.`;
        }
        seenB.add(uid);
      }
    }
    return null;
  };

  const handleSave = async () => {
    if (!tournament || !selectedEvent) return;
    const list = draftsByEvent[selectedEvent.id] ?? [];
    const validationError = validate(list);
    if (validationError) {
      setError(validationError);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.setMatchups(tournament.id, selectedEvent.id, list);
      setToast(`${SPORT_LABEL[selectedEvent.type]} matchups saved`);
    } catch (err) {
      setError(
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
          (err as Error).message
      );
    } finally {
      setSaving(false);
    }
  };

  const renderBody = () => {
    if (tournamentLoading || teamsLoading) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      );
    }
    if (!tournament) return <Alert severity="info">No active tournament to configure.</Alert>;
    if (teams.length !== 2) {
      return (
        <Alert severity="warning">
          Set up both teams first before configuring matchups.
        </Alert>
      );
    }
    if (!selectedEvent) return null;

    return (
      <>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          For Golf and Disc Golf, each matchup is 2v2 best-ball (each pair uses the lower of the
          two scores per hole). Putt-Putt is 6 x 1v1. Each player may appear in only one matchup
          per sport.
        </Typography>

        <Paper sx={{ mb: 2 }}>
          <Tabs
            value={selectedEvent.id}
            onChange={(_, next) => setSelectedEventId(next)}
            variant="scrollable"
            scrollButtons="auto"
          >
            {orderedEvents.map(e => (
              <Tab key={e.id} label={SPORT_LABEL[e.type]} value={e.id} />
            ))}
          </Tabs>
        </Paper>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Stack spacing={2}>
          {drafts.map((m, mi) => (
            <Paper key={m.matchupNumber} sx={{ p: 2 }}>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
                Matchup {m.matchupNumber}
              </Typography>
              <Box
                sx={{
                  display: 'grid',
                  gap: 2,
                  gridTemplateColumns: { xs: '1fr', md: '1fr auto 1fr' },
                  alignItems: 'center',
                }}
              >
                <Stack spacing={1}>
                  <Typography variant="caption" sx={{ color: teamA.color, fontWeight: 700 }}>
                    {teamA.name}
                  </Typography>
                  {m.teamAPlayerIds.map((uid, slotIdx) => (
                    <FormControl key={slotIdx} size="small" fullWidth>
                      <InputLabel>Player {slotIdx + 1}</InputLabel>
                      <Select
                        label={`Player ${slotIdx + 1}`}
                        value={uid}
                        onChange={e => updateSlot(mi, 'A', slotIdx, e.target.value as string)}
                      >
                        <MenuItem value="">
                          <em>Unassigned</em>
                        </MenuItem>
                        {teamAMembers.map(u => (
                          <MenuItem key={u.id} value={u.id}>
                            {u.name}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  ))}
                </Stack>

                <Typography variant="h6" textAlign="center" color="text.secondary">
                  vs
                </Typography>

                <Stack spacing={1}>
                  <Typography variant="caption" sx={{ color: teamB.color, fontWeight: 700 }}>
                    {teamB.name}
                  </Typography>
                  {m.teamBPlayerIds.map((uid, slotIdx) => (
                    <FormControl key={slotIdx} size="small" fullWidth>
                      <InputLabel>Player {slotIdx + 1}</InputLabel>
                      <Select
                        label={`Player ${slotIdx + 1}`}
                        value={uid}
                        onChange={e => updateSlot(mi, 'B', slotIdx, e.target.value as string)}
                      >
                        <MenuItem value="">
                          <em>Unassigned</em>
                        </MenuItem>
                        {teamBMembers.map(u => (
                          <MenuItem key={u.id} value={u.id}>
                            {u.name}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  ))}
                </Stack>
              </Box>
            </Paper>
          ))}
        </Stack>

        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving\u2026' : `Save ${SPORT_LABEL[selectedEvent.type]} matchups`}
          </Button>
        </Box>
      </>
    );
  };

  return (
    <AdminShell title="Matchups">
      {renderBody()}
      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={2500}
        onClose={() => setToast(null)}
        message={toast ?? ''}
      />
    </AdminShell>
  );
}
