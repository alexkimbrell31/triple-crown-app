'use client';

import { useRouter } from 'next/navigation';
import {
  Card,
  CardActionArea,
  CardContent,
  Stack,
  Typography,
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import GroupsIcon from '@mui/icons-material/Groups';
import SportsGolfIcon from '@mui/icons-material/SportsGolf';
import TerrainIcon from '@mui/icons-material/Terrain';
import LockResetIcon from '@mui/icons-material/LockReset';
import AdminShell from '@/components/AdminShell';

const links = [
  {
    title: 'Tournament Roster',
    subtitle: 'Pick which 12 players are in this year\u2019s Triple Crown.',
    href: '/admin/roster',
    icon: <PeopleIcon fontSize="large" />,
  },
  {
    title: 'Teams',
    subtitle: 'Split the roster into two 6-player teams.',
    href: '/admin/teams',
    icon: <GroupsIcon fontSize="large" />,
  },
  {
    title: 'Matchups',
    subtitle: 'Set the 2v2 pairings for Golf & Disc Golf and 1v1s for Putt-Putt.',
    href: '/admin/matchups',
    icon: <SportsGolfIcon fontSize="large" />,
  },
  {
    title: 'Courses',
    subtitle: 'Edit hole pars, yardage, stroke index, and notes for each sport.',
    href: '/admin/courses',
    icon: <TerrainIcon fontSize="large" />,
  },
  {
    title: 'Reset Password',
    subtitle: 'Set a new password for a user who is locked out.',
    href: '/admin/reset-password',
    icon: <LockResetIcon fontSize="large" />,
  },
];

export default function AdminHomePage() {
  const router = useRouter();
  return (
    <AdminShell title="Admin" backHref="/">
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Configure this year\u2019s Triple Crown.
      </Typography>
      <Stack spacing={2}>
        {links.map(link => (
          <Card key={link.href} elevation={2}>
            <CardActionArea onClick={() => router.push(link.href)}>
              <CardContent sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                {link.icon}
                <div>
                  <Typography variant="h6" fontWeight={700}>
                    {link.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {link.subtitle}
                  </Typography>
                </div>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Stack>
    </AdminShell>
  );
}
