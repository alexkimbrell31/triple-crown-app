import { Router } from 'express';
import { LeaderboardController } from '@/controllers/leaderboardController';
import { TournamentController } from '@/controllers/tournamentController';
import { adminMiddleware } from '@/middleware/auth';

export const tournamentRoutes = Router();

// Public reads (spectator mode) — anyone can view tournament data + leaderboards.
tournamentRoutes.get('/', TournamentController.list);
tournamentRoutes.get('/active', TournamentController.getActive);
tournamentRoutes.get('/:tournamentId/leaderboard', LeaderboardController.get);
tournamentRoutes.get('/:id', TournamentController.getById);

// Admin-only writes.
tournamentRoutes.post('/', adminMiddleware, TournamentController.create);
tournamentRoutes.patch('/:id/status', adminMiddleware, TournamentController.updateStatus);
