'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
  Container,
  Box,
  Typography,
  Card,
  CardContent,
  AppBar,
  Toolbar,
  CircularProgress,
  Stack,
} from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import ScoreboardIcon from '@mui/icons-material/Scoreboard';
import LeaderboardIcon from '@mui/icons-material/Leaderboard';
import EditNoteIcon from '@mui/icons-material/EditNote';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import ExploreIcon from '@mui/icons-material/Explore';
import TuneIcon from '@mui/icons-material/Tune';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import UserAccountMenu from '@/components/UserAccountMenu';

interface NavItem {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  route: string;
  adminOnly?: boolean;
  color: string;
}

const navItems: NavItem[] = [
  {
    title: 'Current Standings',
    subtitle: 'Live leaderboard',
    icon: <LeaderboardIcon fontSize="large" />,
    route: '/standings',
    color: '#1976d2',
  },
  {
    title: 'Scorecards',
    subtitle: 'View and submit scores',
    icon: <ScoreboardIcon fontSize="large" />,
    route: '/scorecards',
    color: '#dc004e',
  },
  {
    title: 'Legends of the Triple Crown',
    subtitle: 'Past champions',
    icon: <EmojiEventsIcon fontSize="large" />,
    route: '/legends',
    color: '#f59e0b',
  },
  // {
  //   title: 'Score Corrections',
  //   subtitle: 'Manage scores',
  //   icon: <EditNoteIcon fontSize="large" />,
  //   route: '/corrections',
  //   color: '#ef5350',
  //   adminOnly: true,
  // },
  // {
  //   title: 'Analytics',
  //   subtitle: 'Win odds and stats',
  //   icon: <ShowChartIcon fontSize="large" />,
  //   route: '/analytics',
  //   color: '#10b981',
  // },
  // {
  //   title: 'Find Courses',
  //   subtitle: 'Course information',
  //   icon: <ExploreIcon fontSize="large" />,
  //   route: '/courses',
  //   color: '#8b5cf6',
  // },
  // {
  //   title: 'Preferences',
  //   subtitle: 'Account settings',
  //   icon: <TuneIcon fontSize="large" />,
  //   route: '/preferences',
  //   color: '#06b6d4',
  // },
  {
    title: 'Account Settings',
    subtitle: 'Update your profile',
    icon: <ManageAccountsIcon fontSize="large" />,
    route: '/account',
    color: '#0ea5e9',
  },
  {
    title: 'Record Book',
    subtitle: 'Historical records',
    icon: <MenuBookIcon fontSize="large" />,
    route: '/records',
    color: '#ec4899',
  },
];

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, loading, user, logout } = useAuth();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50' }}>
      {/* Top Nav */}
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <Typography variant="h6" component="div" fontWeight="bold" sx={{ flexGrow: 1 }}>
            🏆 Triple Crown
          </Typography>
          {user && <UserAccountMenu userName={user.name} onSignOut={handleLogout} />}
        </Toolbar>
      </AppBar>

      {/* Main Content */}
      <Container maxWidth="lg" sx={{ py: 5 }}>
        {/* Welcome */}
        <Box sx={{ mb: 5 }}>
          <Typography variant="h4" component="h1" fontWeight="bold" gutterBottom>
            Welcome back{user?.name ? `, ${user.name}` : ''}! 👋
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Here&apos;s an overview of the Triple Crown competition.
          </Typography>
        </Box>

        {/* Stat Cards */}
        <Stack spacing={2} sx={{ mb: 5 }}>
          {navItems.map((item) => {
            // Filter out admin-only items for non-admin users
            if (item.adminOnly && user?.role !== 'admin' && user?.role !== 'superadmin') {
              return null;
            }

            return (
              <Link key={item.route} href={item.route} style={{ textDecoration: 'none' }}>
                <Card
                  sx={{
                    cursor: 'pointer',
                    transition: 'all 0.2s ease-in-out',
                    '&:hover': {
                      boxShadow: 4,
                      transform: 'translateY(-2px)',
                    },
                    '&:active': {
                      transform: 'translateY(0px)',
                    },
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      {/* Icon */}
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 56,
                          height: 56,
                          borderRadius: 2,
                          bgcolor: `${item.color}15`,
                          color: item.color,
                          flexShrink: 0,
                        }}
                      >
                        {item.icon}
                      </Box>

                      {/* Title & Subtitle */}
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="subtitle1" fontWeight="600" noWrap>
                          {item.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" noWrap>
                          {item.subtitle}
                        </Typography>
                      </Box>

                      {/* Arrow */}
                      <ChevronRightIcon sx={{ color: 'text.secondary', flexShrink: 0 }} />
                    </Box>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </Stack>
      </Container>
    </Box>
  );
}
