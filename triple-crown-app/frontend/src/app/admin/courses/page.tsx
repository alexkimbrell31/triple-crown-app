'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  CircularProgress,
  Paper,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import AdminShell from '@/components/AdminShell';
import CourseEditor from '@/components/CourseEditor';
import { useTournament } from '@/contexts/TournamentContext';
import { Event } from '@/types';

const SPORT_LABEL: Record<Event['type'], string> = {
  golf: 'Golf',
  'disc-golf': 'Disc Golf',
  'putt-putt': 'Putt-Putt',
};

export default function AdminCoursesPage() {
  const { tournament, events, loading, refresh } = useTournament();
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const orderedEvents = useMemo(
    () => [...events].sort((a, b) => a.order - b.order),
    [events]
  );

  useEffect(() => {
    if (!selectedEventId && orderedEvents[0]) {
      setSelectedEventId(orderedEvents[0].id);
    }
  }, [selectedEventId, orderedEvents]);

  const selectedEvent = orderedEvents.find(e => e.id === selectedEventId) ?? null;

  const renderBody = () => {
    if (loading) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      );
    }
    if (!tournament) {
      return <Alert severity="info">No active tournament to configure.</Alert>;
    }
    if (orderedEvents.length === 0) {
      return <Alert severity="info">This tournament has no events yet.</Alert>;
    }
    if (!selectedEvent) return null;

    return (
      <>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Pick a sport, then edit hole details. Add or remove holes as needed &mdash; disc golf,
          for example, can have more than 18. Only par is required per hole; the rest is optional.
        </Typography>

        <Paper sx={{ mb: 2 }}>
          <Tabs
            value={selectedEvent.id}
            onChange={(_, next) => setSelectedEventId(next)}
            variant="fullWidth"
          >
            {orderedEvents.map(e => (
              <Tab key={e.id} label={SPORT_LABEL[e.type]} value={e.id} />
            ))}
          </Tabs>
        </Paper>

        <CourseEditor
          // Force fresh state when switching sports.
          key={selectedEvent.id}
          event={selectedEvent}
          onSaved={() => {
            void refresh();
          }}
        />
      </>
    );
  };

  return <AdminShell title="Courses">{renderBody()}</AdminShell>;
}
