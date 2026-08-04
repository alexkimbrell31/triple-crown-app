'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Alert,
  AppBar,
  Box,
  Button,
  CircularProgress,
  Container,
  IconButton,
  Toolbar,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth } from '@/hooks/useAuth';
import UserAccountMenu from '@/components/UserAccountMenu';

interface AdminShellProps {
  title: string;
  backHref?: string;
  children: ReactNode;
}

/**
 * Wrapper for superadmin-only pages. Renders a consistent header, gates access to
 * `role === 'superadmin'`, and redirects everyone else to `/`.
 */
export default function AdminShell({ title, backHref = '/admin', children }: AdminShellProps) {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading, user, logout } = useAuth();

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (user && user.role !== 'superadmin') {
      router.replace('/');
    }
  }, [authLoading, isAuthenticated, user, router]);

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const renderContent = () => {
    if (authLoading || !user) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      );
    }
    if (user.role !== 'superadmin') {
      return <Alert severity="error">Superadmin access required.</Alert>;
    }
    return children;
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50' }}>
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <IconButton
            color="inherit"
            onClick={() => router.push(backHref)}
            aria-label="Back"
            sx={{ mr: 1 }}
          >
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" component="div" fontWeight="bold" sx={{ flexGrow: 1 }}>
            {title}
          </Typography>
          {user ? (
            <UserAccountMenu userName={user.name} onSignOut={handleLogout} />
          ) : (
            <Button color="inherit" onClick={() => router.push('/login')}>
              Sign in
            </Button>
          )}
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 5 }}>
        {renderContent()}
      </Container>
    </Box>
  );
}
