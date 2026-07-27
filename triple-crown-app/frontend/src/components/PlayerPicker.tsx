'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AppBar,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Container,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth } from '@/hooks/useAuth';
import { useRoster } from '@/hooks/useRoster';
import UserAccountMenu from '@/components/UserAccountMenu';

const FOOTER_HEIGHT = 88; // px — accounts for button + padding

const SPORT_LABEL: Record<string, string> = {
  golf: 'Golf',
  'disc-golf': 'Disc Golf',
  'putt-putt': 'Putt Putt',
};

interface PlayerPickerProps {
  sport: 'golf' | 'disc-golf' | 'putt-putt';
}

export default function PlayerPicker({ sport }: PlayerPickerProps) {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading, user, logout } = useAuth();
  const { users, loading: rosterLoading, error: rosterError } = useRoster();

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [hasInitializedSelection, setHasInitializedSelection] = useState(false);

  // Auth gate
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  // Pre-check the current user once, after both auth + roster resolve
  useEffect(() => {
    if (hasInitializedSelection) return;
    if (!user || !users) return;
    // Only pre-check if the current user actually appears in the roster
    if (users.some(u => u.id === user.id)) {
      setSelected(new Set([user.id]));
    } else {
      setSelected(new Set());
    }
    setHasInitializedSelection(true);
  }, [user, users, hasInitializedSelection]);

  const orderedUsers = useMemo(() => {
    if (!users) return [];
    // Current user first (if in roster), then others in original order (already sorted by name from backend)
    if (!user) return users;
    const currentIdx = users.findIndex(u => u.id === user.id);
    if (currentIdx === -1) return users;
    return [users[currentIdx], ...users.filter(u => u.id !== user.id)];
  }, [users, user]);

  const toggle = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleContinue = () => {
    if (selected.size === 0) return;
    // Preserve display order: current user first, then rest as shown
    const ids = orderedUsers.filter(u => selected.has(u.id)).map(u => u.id);
    router.push(`/scorecards/${sport}?players=${ids.join(',')}`);
  };

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  if (authLoading || (isAuthenticated && rosterLoading && !users)) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!isAuthenticated) return null;

  const count = selected.size;
  const buttonLabel = `Score for ${count} player${count === 1 ? '' : 's'}`;

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <Button
            color="inherit"
            startIcon={<ArrowBackIcon />}
            onClick={() => router.push('/scorecards')}
            sx={{ mr: 2 }}
          >
            Back
          </Button>
          <Typography variant="h6" component="div" fontWeight="bold" sx={{ flexGrow: 1 }}>
            {SPORT_LABEL[sport] ?? 'Scorecard'}
          </Typography>
          {user && <UserAccountMenu userName={user.name} onSignOut={handleLogout} />}
        </Toolbar>
      </AppBar>

      <Container
        maxWidth="sm"
        sx={{
          flex: 1,
          py: 3,
          // Ensure last row scrolls fully clear of the fixed footer
          pb: `${FOOTER_HEIGHT + 16}px`,
        }}
      >
        <Typography variant="h5" component="h1" fontWeight="bold" gutterBottom>
          Select players
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Choose everyone you&apos;ll be entering scores for.
        </Typography>

        {rosterError && (
          <Typography color="error" sx={{ mb: 2 }}>
            Failed to load players: {rosterError.message}
          </Typography>
        )}

        <List
          sx={{
            bgcolor: 'background.paper',
            borderRadius: 1,
            boxShadow: 1,
            py: 0,
          }}
        >
          {orderedUsers.map((u, idx) => {
            const isChecked = selected.has(u.id);
            const isCurrentUser = user?.id === u.id;
            return (
              <ListItem
                key={u.id}
                disablePadding
                divider={idx < orderedUsers.length - 1}
              >
                <ListItemButton onClick={() => toggle(u.id)} sx={{ py: 1.5 }}>
                  <ListItemIcon sx={{ minWidth: 44 }}>
                    <Checkbox
                      edge="start"
                      checked={isChecked}
                      tabIndex={-1}
                      disableRipple
                      inputProps={{ 'aria-label': `Select ${u.name}` }}
                    />
                  </ListItemIcon>
                  <ListItemText
                    primary={u.name}
                    secondary={isCurrentUser ? 'You' : undefined}
                    primaryTypographyProps={{ fontWeight: 500 }}
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
          {orderedUsers.length === 0 && !rosterLoading && (
            <ListItem>
              <ListItemText primary="No players found." />
            </ListItem>
          )}
        </List>
      </Container>

      <Box
        sx={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          bgcolor: 'background.paper',
          borderTop: 1,
          borderColor: 'divider',
          py: 2,
          px: 2,
          zIndex: (t) => t.zIndex.appBar,
        }}
      >
        <Container maxWidth="sm" disableGutters>
          <Button
            variant="contained"
            size="large"
            fullWidth
            disabled={count === 0}
            onClick={handleContinue}
          >
            {buttonLabel}
          </Button>
        </Container>
      </Box>
    </Box>
  );
}
