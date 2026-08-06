'use client';

import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  FormControl,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Paper,
  Radio,
  Select,
  SelectChangeEvent,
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
import { UserRole } from '@/types';

interface ResetResult {
  name: string;
  email: string;
  password: string;
}

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'player', label: 'Player' },
  { value: 'admin', label: 'Admin' },
  { value: 'superadmin', label: 'Superadmin' },
];

export default function AdminResetPasswordPage() {
  const { users, refresh } = useRoster();
  const { user: currentUser } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ResetResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [savingRoleFor, setSavingRoleFor] = useState<Set<string>>(new Set());

  const sortedUsers = useMemo(() => {
    if (!users) return [];
    return [...users].sort((a, b) => a.name.localeCompare(b.name));
  }, [users]);

  const handleSubmit = async () => {
    if (!selectedId || newPassword.length < 8) return;
    const target = sortedUsers.find(u => u.id === selectedId);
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

  const handleRoleChange = async (userId: string, nextRole: UserRole) => {
    const target = sortedUsers.find(u => u.id === userId);
    if (!target || target.role === nextRole) return;
    setSavingRoleFor(prev => {
      const next = new Set(prev);
      next.add(userId);
      return next;
    });
    try {
      await api.updateUserRole(userId, nextRole);
      await refresh();
      setToast(`${target.name} is now ${nextRole}`);
    } catch (err) {
      const message =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        (err as Error).message;
      setToast(message);
    } finally {
      setSavingRoleFor(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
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
        Pick a user, set a new password, then share it with them. You can also change a user&apos;s role
        directly from the list.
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
          {sortedUsers.map((u, idx) => {
            const isSelf = u.id === currentUser?.id;
            const isSavingRole = savingRoleFor.has(u.id);
            return (
              <div key={u.id}>
                {idx > 0 && <Divider component="li" />}
                <ListItem
                  disablePadding
                  secondaryAction={
                    <Stack direction="row" spacing={1} alignItems="center">
                      {isSavingRole && <CircularProgress size={16} />}
                      <FormControl size="small" sx={{ minWidth: 140 }}>
                        <Select
                          value={u.role}
                          onChange={(e: SelectChangeEvent) =>
                            handleRoleChange(u.id, e.target.value as UserRole)
                          }
                          onClick={e => e.stopPropagation()}
                          disabled={isSelf || isSavingRole}
                          aria-label={`Role for ${u.name}`}
                        >
                          {ROLE_OPTIONS.map(opt => (
                            <MenuItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Stack>
                  }
                >
                  <ListItemButton
                    onClick={() => !isSelf && setSelectedId(u.id)}
                    disabled={isSelf}
                    sx={{ pr: 22 }}
                  >
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      <Radio
                        edge="start"
                        checked={selectedId === u.id}
                        tabIndex={-1}
                        disableRipple
                        disabled={isSelf}
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={u.name}
                      secondary={isSelf ? `${u.email} (you)` : u.email}
                    />
                  </ListItemButton>
                </ListItem>
              </div>
            );
          })}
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
