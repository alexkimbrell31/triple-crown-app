'use client';

import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Radio,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import AdminShell from '@/components/AdminShell';
import { useRoster } from '@/hooks/useRoster';
import { useAuth } from '@/hooks/useAuth';
import api from '@/services/api';

interface ResetResult {
  name: string;
  email: string;
  password: string;
}

export default function AdminResetPasswordPage() {
  const { users } = useRoster();
  const { user: currentUser } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ResetResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const pickableUsers = useMemo(() => {
    if (!users) return [];
    return [...users]
      .filter(u => u.id !== currentUser?.id)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [users, currentUser]);

  const handleSubmit = async () => {
    if (!selectedId || newPassword.length < 8) return;
    const target = pickableUsers.find(u => u.id === selectedId);
    if (!target) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.resetUserPassword(selectedId, newPassword);
      setResult({ name: target.name, email: target.email, password: newPassword });
      setNewPassword('');
      setSelectedId(null);
    } catch (err) {
      setError(
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
          (err as Error).message
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.password);
      setToast('Password copied');
    } catch {
      setToast('Copy failed');
    }
  };

  return (
    <AdminShell title="Reset Password">
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Pick a user, set a new password, then share it with them.
      </Typography>

      {result && (
        <Alert severity="success" sx={{ mb: 2 }}>
          <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>
            Password reset for {result.name} ({result.email})
          </Typography>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography
              variant="body1"
              sx={{
                fontFamily: 'monospace',
                bgcolor: 'background.paper',
                px: 1,
                py: 0.5,
                borderRadius: 1,
                border: '1px solid',
                borderColor: 'divider',
              }}
            >
              {result.password}
            </Typography>
            <IconButton size="small" onClick={handleCopy} aria-label="Copy password">
              <ContentCopyIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Paper sx={{ mb: 3 }}>
        <List disablePadding>
          {pickableUsers.map((u, idx) => (
            <div key={u.id}>
              {idx > 0 && <Divider component="li" />}
              <ListItemButton onClick={() => setSelectedId(u.id)}>
                <ListItemIcon>
                  <Radio
                    edge="start"
                    checked={selectedId === u.id}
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

      <TextField
        label="New password"
        type="text"
        fullWidth
        value={newPassword}
        onChange={e => setNewPassword(e.target.value)}
        helperText="Minimum 8 characters."
        autoComplete="off"
        sx={{ mb: 2 }}
      />

      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={!selectedId || newPassword.length < 8 || submitting}
        >
          {submitting ? 'Setting\u2026' : 'Set password'}
        </Button>
      </Box>

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={2500}
        onClose={() => setToast(null)}
        message={toast ?? ''}
      />
    </AdminShell>
  );
}
