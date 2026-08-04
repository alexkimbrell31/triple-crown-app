'use client';

import { useRef, useState, type MouseEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Button,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import LogoutIcon from '@mui/icons-material/Logout';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import { useAuth } from '@/hooks/useAuth';

interface UserAccountMenuProps {
  userName: string;
  onSignOut: () => Promise<void> | void;
  disabled?: boolean;
}

export default function UserAccountMenu({ userName, onSignOut, disabled = false }: UserAccountMenuProps) {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const menuOpen = Boolean(anchorEl);
  const sheetOpen = drawerOpen;
  const showAdminLink = user?.role === 'superadmin';

  const openMenu = (event: MouseEvent<HTMLButtonElement>) => {
    if (disabled || isSigningOut) return;
    if (isMobile) {
      setDrawerOpen(true);
      return;
    }
    setAnchorEl(event.currentTarget);
  };

  const closeMenu = () => {
    setAnchorEl(null);
    setDrawerOpen(false);
  };

  const handleAdmin = () => {
    closeMenu();
    router.push('/admin');
  };

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    closeMenu();
    try {
      await onSignOut();
    } finally {
      setIsSigningOut(false);
    }
  };

  const userButton = (
    <Button
      ref={triggerRef}
      onClick={openMenu}
      disabled={disabled || isSigningOut}
      variant="outlined"
      color="inherit"
      id="user-account-menu-trigger"
      aria-haspopup="menu"
      aria-expanded={menuOpen || sheetOpen ? 'true' : undefined}
      aria-label={`Account menu for ${userName}`}
      sx={{
        ml: 'auto',
        color: 'white',
        borderColor: 'rgba(255,255,255,0.5)',
        textTransform: 'none',
        px: 2,
        maxWidth: { xs: 140, sm: 220 },
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        textOverflow: 'ellipsis',
        display: 'inline-flex',
        alignItems: 'center',
      }}
    >
      {userName}
    </Button>
  );

  return (
    <>
      {userButton}

      <Menu
        anchorEl={anchorEl}
        open={menuOpen && !isMobile}
        onClose={closeMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        MenuListProps={{ 'aria-labelledby': 'user-account-menu-trigger' }}
      >
        {showAdminLink && (
          <MenuItem onClick={handleAdmin}>
            <ListItemIcon>
              <AdminPanelSettingsIcon fontSize="small" />
            </ListItemIcon>
            Admin
          </MenuItem>
        )}
        <MenuItem onClick={handleSignOut} disabled={isSigningOut}>
          <ListItemIcon>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          Sign out
        </MenuItem>
      </Menu>

      <Drawer
        anchor="bottom"
        open={sheetOpen && isMobile}
        onClose={closeMenu}
        PaperProps={{
          sx: {
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            px: 2,
            pb: 2,
            pt: 1,
          },
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 420, mx: 'auto' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 1 }}>
            <Box sx={{ fontWeight: 700 }}>{userName}</Box>
            <Button onClick={closeMenu} size="small">
              Close
            </Button>
          </Box>
          <Divider sx={{ mb: 1 }} />
          <List disablePadding>
            {showAdminLink && (
              <ListItemButton onClick={handleAdmin} sx={{ borderRadius: 2 }}>
                <ListItemIcon>
                  <AdminPanelSettingsIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="Admin" />
              </ListItemButton>
            )}
            <ListItemButton onClick={handleSignOut} disabled={isSigningOut} sx={{ borderRadius: 2 }}>
              <ListItemIcon>
                <LogoutIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary="Sign out" />
            </ListItemButton>
          </List>
        </Box>
      </Drawer>
    </>
  );
}
