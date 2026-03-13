import { Express } from 'express';
import { authRoutes } from '@/routes/authRoutes';
import { tournamentRoutes } from '@/routes/tournamentRoutes';
import { scoreRoutes } from '@/routes/scoreRoutes';
import { eventRoutes } from '@/routes/eventRoutes';
import { userRoutes } from '@/routes/userRoutes';

export function setupRoutes(app: Express): void {
  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);

  app.use('/api/tournaments', tournamentRoutes);

  app.use('/api/events', eventRoutes);

  app.use('/api/scores', scoreRoutes);

  app.use('/api/users', userRoutes);

  // TODO: Add analytics routes
  // app.use('/api/analytics', analyticsRoutes);
}
