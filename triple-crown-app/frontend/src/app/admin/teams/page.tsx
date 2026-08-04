'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AdminShell from '@/components/AdminShell';
import { useRoster } from '@/hooks/useRoster';
import { useTournament } from '@/contexts/TournamentContext';
import api from '@/services/api';
import { User } from '@/types';

const EXPECTED_TEAM_SIZE = 6;

interface TeamDraft {
  id?: string;
  name: string;
  color: string;
  memberIds: string[];
}

const DEFAULT_DRAFTS: TeamDraft[] = [
  { name: 'Team Alpha', color: '#1976d2', memberIds: [] },
  { name: 'Team Bravo', color: '#dc004e', memberIds: [] },
];

export default function AdminTeamsPage() {
  const { rosterUsers, loading: rosterLoading } = useRoster();
  const { tournament } = useTournament();
  const [teams, setTeams] = useState<TeamDraft[]>(DEFAULT_DRAFTS);
  const [initialized, setInitialized] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (initialized || !tournament) return;
    (async () => {
      try {
        const loaded = await api.getTeams(tournament.id);
        if (loaded.length === 2) {
          setTeams([
            { id: loaded[0].id, name: loaded[0].name, color: loaded[0].color, memberIds: loaded[0].memberIds },
            { id: loaded[1].id, name: loaded[1].name, color: loaded[1].color, memberIds: loaded[1].memberIds },
          ]);
        }
      } catch {
        // ignore — leave defaults
      } finally {
        setInitialized(true);
      }
    })();
  }, [initialized, tournament]);

  const usersById = useMemo(() => {
    const map = new Map<string, User>();
    (rosterUsers ?? []).forEach(u => map.set(u.id, u));
    return map;
  }, [rosterUsers]);

  const unassigned = useMemo(() => {
    if (!rosterUsers) return [];
    const claimed = new Set(teams.flatMap(t => t.memberIds));
    return rosterUsers
      .filter(u => !claimed.has(u.id))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [rosterUsers, teams]);

  const assignToTeam = (teamIdx: number, userId: string) => {
    setTeams(prev =>
      prev.map((t, i) => {
        if (i === teamIdx) {
          if (t.memberIds.includes(userId)) return t;
          return { ...t, memberIds: [...t.memberIds, userId] };
        }
        // Remove from other team if present.
        return { ...t, memberIds: t.memberIds.filter(id => id !== userId) };
      })
    );
  };

  const unassign = (userId: string) => {
    setTeams(prev => prev.map(t => ({ ...t, memberIds: t.memberIds.filter(id => id !== userId) })));
  };

  const updateTeamField = (teamIdx: number, field: 'name' | 'color', value: string) => {
    setTeams(prev => prev.map((t, i) => (i === teamIdx ? { ...t, [field]: value } : t)));
  };

  const handleSave = async () => {
    if (!tournament) return;
    setSaving(true);
    setError(null);
    try {
      const saved = await api.setTeams(
        tournament.id,
        teams.map(t => ({
          id: t.id,
          name: t.name,
          color: t.color,
          memberIds: t.memberIds,
        }))
      );
      // Re-sync ids from server (in case teams were created).
      if (saved.length === 2) {
        setTeams(saved.map(s => ({ id: s.id, name: s.name, color: s.color, memberIds: s.memberIds })));
      }
      setToast('Teams saved');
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
    if (!tournament) return <Alert severity="info">No active tournament to configure.</Alert>;
    if (rosterLoading && !rosterUsers) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      );
    }
    if (!rosterUsers) return null;

    return (
      <>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Split the tournament roster into two 6-player teams. Set the name and hex color for
          each team.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
            mb: 3,
          }}
        >
          {/* Unassigned column */}
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>
              Unassigned ({unassigned.length})
            </Typography>
            <List dense disablePadding>
              {unassigned.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  Everyone is assigned.
                </Typography>
              )}
              {unassigned.map(u => (
                <ListItem
                  key={u.id}
                  secondaryAction={
                    <Stack direction="row" spacing={0.5}>
                      <IconButton
                        edge="end"
                        size="small"
                        aria-label={`Assign ${u.name} to Team A`}
                        onClick={() => assignToTeam(0, u.id)}
                      >
                        <ArrowBackIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        edge="end"
                        size="small"
                        aria-label={`Assign ${u.name} to Team B`}
                        onClick={() => assignToTeam(1, u.id)}
                      >
                        <ArrowForwardIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  }
                >
                  <ListItemText primary={u.name} />
                </ListItem>
              ))}
            </List>
          </Paper>

          {teams.map((team, idx) => (
            <Paper key={idx} sx={{ p: 2, borderTop: `4px solid ${team.color}` }}>
              <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
                <TextField
                  label="Team name"
                  size="small"
                  value={team.name}
                  onChange={e => updateTeamField(idx, 'name', e.target.value)}
                  fullWidth
                />
                <TextField
                  label="Color"
                  size="small"
                  type="color"
                  value={team.color}
                  onChange={e => updateTeamField(idx, 'color', e.target.value)}
                  sx={{ width: 90 }}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Stack>
              <Chip
                label={`${team.memberIds.length} / ${EXPECTED_TEAM_SIZE}`}
                color={team.memberIds.length === EXPECTED_TEAM_SIZE ? 'success' : 'default'}
                size="small"
                sx={{ mb: 1 }}
              />
              <Divider sx={{ mb: 1 }} />
              <List dense disablePadding>
                {team.memberIds.map(uid => (
                  <ListItem
                    key={uid}
                    secondaryAction={
                      <Button size="small" onClick={() => unassign(uid)}>
                        Remove
                      </Button>
                    }
                  >
                    <ListItemText primary={usersById.get(uid)?.name ?? uid} />
                  </ListItem>
                ))}
              </List>
            </Paper>
          ))}
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving\u2026' : 'Save teams'}
          </Button>
        </Box>
      </>
    );
  };

  return (
    <AdminShell title="Teams">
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
