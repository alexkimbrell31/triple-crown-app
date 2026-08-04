'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  AppBar,
  Box,
  Button,
  CircularProgress,
  Container,
  IconButton,
  Paper,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Toolbar,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { useAuth } from '@/hooks/useAuth';
import { usePolling } from '@/hooks/usePolling';
import UserAccountMenu from '@/components/UserAccountMenu';
import TeamCompetitionSection from '@/components/TeamCompetitionSection';
import api from '@/services/api';
import { Event, Leaderboard, TeamStandings, Tournament } from '@/types';

type EventType = 'disc-golf' | 'golf' | 'putt-putt';
type TabValue = 'overall' | EventType;

const EVENT_TYPE_LABELS: Record<EventType, string> = {
  'disc-golf': 'Disc Golf',
  golf: 'Golf',
  'putt-putt': 'Putt Putt',
};

// Shorter labels used only in the tab strip so all four tabs fit on narrow screens.
const EVENT_TAB_LABELS: Record<EventType, string> = {
  'disc-golf': 'Disc',
  golf: 'Golf',
  'putt-putt': 'Putt',
};

const POLL_INTERVAL_MS = 30_000;

function formatToPar(toPar: number): string {
  if (toPar === 0) return 'E';
  return toPar > 0 ? `+${toPar}` : `${toPar}`;
}

export default function StandingsPage() {
  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuth();

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [tournamentLoading, setTournamentLoading] = useState(true);
  const [tournamentError, setTournamentError] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState<TabValue>('overall');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { tournament: t, events: e } = await api.getActiveTournament();
        if (cancelled) return;
        setTournament(t ?? null);
        setEvents(Array.isArray(e) ? e : []);
      } catch (err) {
        if (cancelled) return;
        // A 404 "no active tournament" is a valid state, not an error.
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status === 404) {
          setTournament(null);
          setEvents([]);
        } else {
          setTournamentError(
            err instanceof Error ? err.message : 'Failed to load tournament'
          );
        }
      } finally {
        if (!cancelled) setTournamentLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const tournamentId = tournament?.id;

  // Only show event tabs for event types present on this tournament, in Event.order.
  const availableEventTypes = useMemo<EventType[]>(() => {
    return events
      .slice()
      .sort((a, b) => a.order - b.order)
      .map(e => e.type)
      .filter((t): t is EventType =>
        t === 'disc-golf' || t === 'golf' || t === 'putt-putt'
      );
  }, [events]);

  const fetchLeaderboard = useCallback(async (): Promise<Leaderboard | null> => {
    if (!tournamentId) return null;
    return api.getLeaderboard(
      tournamentId,
      selectedTab === 'overall' ? undefined : selectedTab
    );
  }, [tournamentId, selectedTab]);

  const {
    data: leaderboard,
    loading: leaderboardLoading,
    error: leaderboardError,
  } = usePolling<Leaderboard | null>(fetchLeaderboard, {
    interval: POLL_INTERVAL_MS,
    enabled: Boolean(tournamentId),
  });

  const fetchTeamStandings = useCallback(async (): Promise<TeamStandings | null> => {
    if (!tournamentId) return null;
    return api.getTeamStandings(tournamentId);
  }, [tournamentId]);

  const {
    data: teamStandings,
    loading: teamStandingsLoading,
    error: teamStandingsError,
  } = usePolling<TeamStandings | null>(fetchTeamStandings, {
    interval: POLL_INTERVAL_MS,
    enabled: Boolean(tournamentId),
  });

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const renderHeaderRight = () => {
    if (isAuthenticated && user) {
      return <UserAccountMenu userName={user.name} onSignOut={handleLogout} />;
    }
    return (
      <Button color="inherit" onClick={() => router.push('/login')}>
        Sign in
      </Button>
    );
  };

  const renderContent = () => {
    if (tournamentLoading) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      );
    }

    if (tournamentError) {
      return <Alert severity="error">{tournamentError}</Alert>;
    }

    if (!tournament) {
      return (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <EmojiEventsIcon sx={{ fontSize: 80, color: 'grey.300', mb: 2 }} />
          <Typography variant="h5" fontWeight="bold" gutterBottom>
            No Active Tournament
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Check back when the next Triple Crown kicks off.
          </Typography>
        </Box>
      );
    }

    const showEventBreakdown = selectedTab === 'overall';
    const standings = leaderboard?.standings ?? [];

    return (
      <>
        <Box sx={{ mb: 2 }}>
          <Typography variant="h5" fontWeight="bold">
            {tournament.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {tournament.location} · {tournament.year}
          </Typography>
        </Box>

        <Paper sx={{ mb: 2 }}>
          <Tabs
            value={selectedTab}
            onChange={(_, next: TabValue) => setSelectedTab(next)}
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab label="All" value="overall" />
            {availableEventTypes.map(type => (
              <Tab key={type} label={EVENT_TAB_LABELS[type]} value={type} />
            ))}
          </Tabs>
        </Paper>

        {leaderboardError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            Failed to load standings: {leaderboardError.message}
          </Alert>
        )}

        {leaderboardLoading && !leaderboard ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : standings.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 6 }}>
            <Typography variant="body1" color="text.secondary">
              No scores yet.
            </Typography>
          </Box>
        ) : (
          <TableContainer component={Paper}>
            <Table
              size="small"
              sx={{
                '& td, & th': { px: showEventBreakdown ? 1.25 : 0.25 },
                '& td:first-of-type, & th:first-of-type': { pl: 2 },
                '& td:last-of-type, & th:last-of-type': { pr: 2 },
              }}
            >
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold', width: 16, px: 0.5 }} align="left" />
                  <TableCell sx={{ fontWeight: 'bold' }} align="left">Player</TableCell>
                  {!showEventBreakdown && (
                    <TableCell sx={{ fontWeight: 'bold' }} align="left">Thru</TableCell>
                  )}
                  {showEventBreakdown &&
                    availableEventTypes.map(type => (
                      <TableCell
                        key={type}
                        sx={{ fontWeight: 'bold', width: '18%' }}
                        align="left"
                      >
                        {EVENT_TYPE_LABELS[type]}
                      </TableCell>
                    ))}
                  <TableCell sx={{ fontWeight: 'bold', pl: 2 }} align="left">
                    Score
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {standings.map(entry => {
                  const isCurrentUser = user?.id === entry.playerId;
                  return (
                    <TableRow
                      key={entry.playerId}
                      sx={{
                        bgcolor: isCurrentUser ? 'action.selected' : undefined,
                        '& td': isCurrentUser ? { fontWeight: 600 } : undefined,
                      }}
                    >
                      <TableCell align="left" sx={{ width: 16, px: 0.5 }}>{entry.rank}</TableCell>
                      <TableCell align="left">{entry.playerName}</TableCell>
                      {!showEventBreakdown && (
                        <TableCell align="left">{entry.holesPlayed}</TableCell>
                      )}
                      {showEventBreakdown &&
                        availableEventTypes.map(type => {
                          const evt = entry.eventScores?.find(
                            es => es.eventType === type
                          );
                          const started = (evt?.holesPlayed ?? 0) > 0;
                          return (
                            <TableCell
                              key={type}
                              align="left"
                              sx={{
                                color: started ? 'text.primary' : 'text.disabled',
                                fontStyle: started ? 'normal' : 'italic',
                              }}
                            >
                              {started ? evt!.score : '—'}
                            </TableCell>
                          );
                        })}
                      <TableCell align="left" sx={{ pl: 2 }}>
                        {showEventBreakdown
                          ? entry.score
                          : `${entry.score} (${formatToPar(entry.toPar)})`}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        <TeamCompetitionSection
          standings={teamStandings}
          loading={teamStandingsLoading}
          error={teamStandingsError}
        />
      </>
    );
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50' }}>
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <IconButton
            color="inherit"
            onClick={() => router.back()}
            aria-label="Back"
            sx={{ mr: 1 }}
          >
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" component="div" fontWeight="bold" sx={{ flexGrow: 1 }}>
            Current Standings
          </Typography>
          {renderHeaderRight()}
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 5 }}>
        {renderContent()}
      </Container>
    </Box>
  );
}
