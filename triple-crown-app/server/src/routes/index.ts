import { Express } from 'express';
import { authRoutes } from '@/routes/authRoutes';
import { tournamentRoutes } from '@/routes/tournamentRoutes';
import { scoreRoutes } from '@/routes/scoreRoutes';

export function setupRoutes(app: Express): void {
  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);

  app.use('/api/tournaments', tournamentRoutes);

  app.use('/api/scores', scoreRoutes);

  // TODO: Add user routes
  // app.use('/api/users', userRoutes);

  // TODO: Add analytics routes
  // app.use('/api/analytics', analyticsRoutes);
}
