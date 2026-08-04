'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Snackbar,
  Typography,
} from '@mui/material';
import AdminShell from '@/components/AdminShell';
import { useRoster } from '@/hooks/useRoster';
import { useTournament } from '@/contexts/TournamentContext';
import api from '@/services/api';

const EXPECTED_ROSTER_SIZE = 12;

export default function AdminRosterPage() {
  const { users, rosterIds, refreshRoster, loading: rosterLoading } = useRoster();
  const { tournament } = useTournament();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [initialized, setInitialized] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (initialized) return;
    if (rosterIds.length > 0) {
      setSelected(new Set(rosterIds));
      setInitialized(true);
    } else if (users) {
      // No roster set yet — leave selection empty.
      setInitialized(true);
    }
  }, [initialized, rosterIds, users]);

  const sortedUsers = useMemo(() => {
    if (!users) return [];
    return [...users].sort((a, b) => a.name.localeCompare(b.name));
  }, [users]);

  const toggle = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSave = async () => {
    if (!tournament) return;
    setSaving(true);
    setError(null);
    try {
      await api.setRoster(tournament.id, Array.from(selected));
      await refreshRoster();
      setToast('Roster saved');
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
    if (!tournament) {
      return <Alert severity="info">No active tournament to configure.</Alert>;
    }
    if (rosterLoading && !users) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      );
    }
    if (!users) return null;

    const count = selected.size;
    const countColor =
      count === EXPECTED_ROSTER_SIZE
        ? 'success.main'
        : count > EXPECTED_ROSTER_SIZE
        ? 'error.main'
        : 'warning.main';

    return (
      <>
        <Box sx={{ mb: 2 }}>
          <Typography variant="body1">
            {tournament.name} ({tournament.year})
          </Typography>
          <Typography variant="body2" sx={{ color: countColor }}>
            {count} of {EXPECTED_ROSTER_SIZE} players selected
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Paper>
          <List disablePadding>
            {sortedUsers.map((u, idx) => (
              <div key={u.id}>
                {idx > 0 && <Divider component="li" />}
                <ListItemButton onClick={() => toggle(u.id)}>
                  <ListItemIcon>
                    <Checkbox
                      edge="start"
                      checked={selected.has(u.id)}
                      tabIndex={-1}
                      disableRipple
                    />
                  </ListItemIcon>
                  <ListItemText primary={u.name} secondary={u.email} />
                </ListItemButton>
              </div>
            ))}
          </List>
        </Paper>

        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? 'Saving\u2026' : 'Save roster'}
          </Button>
        </Box>
      </>
    );
  };

  return (
    <AdminShell title="Tournament Roster">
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
