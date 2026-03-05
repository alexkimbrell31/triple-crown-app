import { Express } from 'express';

export function setupRoutes(app: Express): void {
  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // TODO: Add auth routes
  // app.use('/api/auth', authRoutes);

  // TODO: Add tournament routes
  // app.use('/api/tournaments', tournamentRoutes);

  // TODO: Add score routes
  // app.use('/api/scores', scoreRoutes);

  // TODO: Add user routes
  // app.use('/api/users', userRoutes);

  // TODO: Add analytics routes
  // app.use('/api/analytics', analyticsRoutes);
}
