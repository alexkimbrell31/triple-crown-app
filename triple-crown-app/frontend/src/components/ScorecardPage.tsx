'use client';

import { useEffect, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Alert,
  AppBar,
  Box,
  Button,
  CircularProgress,
  Toolbar,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ScorecardShell from '@/components/ScorecardShell';
import UserAccountMenu from '@/components/UserAccountMenu';
import { useAuth } from '@/hooks/useAuth';
import { useCurrentEvent } from '@/hooks/useCurrentEvent';
import { useRoster } from '@/hooks/useRoster';

const SPORT_LABEL: Record<string, string> = {
  golf: 'Golf',
  'disc-golf': 'Disc Golf',
  'putt-putt': 'Putt Putt',
};

interface ScorecardPageProps {
  sport: 'golf' | 'disc-golf' | 'putt-putt';
}

export default function ScorecardPage({ sport }: ScorecardPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, loading: authLoading, user, logout } = useAuth();
  const { event, holePars, usingFallback } = useCurrentEvent(sport);
  const { users, loading: rosterLoading } = useRoster();

  const playerIds = useMemo(() => {
    const raw = searchParams.get('players');
    if (!raw) return [];
    return raw
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  }, [searchParams]);

  // Auth gate
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  // Redirect back to picker if no players in query
  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    if (playerIds.length === 0) {
      router.replace(`/scorecards/${sport}/players`);
    }
  }, [authLoading, isAuthenticated, playerIds.length, router, sport]);

  const players = useMemo(() => {
    if (!users) return null;
    // Resolve each id → { id, name } preserving the query-param order.
    // If an id isn't in the roster, fall back to a placeholder name so the UI still renders.
    return playerIds.map(id => {
      const u = users.find(x => x.id === id);
      return { id, name: u?.name ?? 'Unknown player' };
    });
  }, [users, playerIds]);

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
  if (playerIds.length === 0) return null; // redirect in flight

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50' }}>
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <Button
            color="inherit"
            startIcon={<ArrowBackIcon />}
            onClick={() => router.push(`/scorecards/${sport}/players`)}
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

      {usingFallback && (
        <Alert severity="info" sx={{ m: 2 }}>
          Playing offline — scores won&apos;t sync until a {SPORT_LABEL[sport] ?? sport} event is set up in the active tournament.
        </Alert>
      )}

      {players && (
        <ScorecardShell
          event={event}
          players={players}
          pars={holePars}
        />
      )}
    </Box>
  );
}
