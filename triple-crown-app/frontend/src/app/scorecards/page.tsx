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
  Button,
  AppBar,
  Toolbar,
  Chip,
  CircularProgress,
  Stack,
} from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import GolfCourseIcon from '@mui/icons-material/GolfCourse';
import SportsIcon from '@mui/icons-material/Sports';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

interface SportItem {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  route: string;
  color: string;
}

const sportItems: SportItem[] = [
  {
    title: 'Golf',
    subtitle: '18 holes - Par 72',
    icon: <GolfCourseIcon fontSize="large" />,
    route: '/scorecards/golf',
    color: '#2e7d32',
  },
  {
    title: 'Disc Golf',
    subtitle: '18 holes - Par 58',
    icon: <SportsIcon fontSize="large" />,
    route: '/scorecards/disc-golf',
    color: '#1565c0',
  },
  {
    title: 'Putt Putt',
    subtitle: '18 holes - Par 36',
    icon: <GolfCourseIcon fontSize="large" />,
    route: '/scorecards/putt-putt',
    color: '#7b1fa2',
  },
];

export default function ScorecardsPage() {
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
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <Button
            color="inherit"
            startIcon={<ArrowBackIcon />}
            onClick={() => router.push('/')}
            sx={{ mr: 2 }}
          >
            Back
          </Button>
          <Typography variant="h6" component="div" fontWeight="bold" sx={{ flexGrow: 1 }}>
            Scorecards
          </Typography>
          {user && (
            <Chip
              label={user.name}
              variant="outlined"
              sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.5)', mr: 2 }}
            />
          )}
          <Button
            color="inherit"
            startIcon={<LogoutIcon />}
            onClick={handleLogout}
            size="small"
          >
            Sign Out
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 5 }}>
        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" component="h1" fontWeight="bold" gutterBottom>
            Choose a Sport
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Select a sport to start entering your scorecard.
          </Typography>
        </Box>

        <Stack spacing={2}>
          {sportItems.map((item) => (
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
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="subtitle1" fontWeight="600" noWrap>
                        {item.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" noWrap>
                        {item.subtitle}
                      </Typography>
                    </Box>
                    <ChevronRightIcon sx={{ color: 'text.secondary', flexShrink: 0 }} />
                  </Box>
                </CardContent>
              </Card>
            </Link>
          ))}
        </Stack>
      </Container>
    </Box>
  );
}
