import { Router } from 'express';
import { LeaderboardController } from '@/controllers/leaderboardController';
import { TournamentController } from '@/controllers/tournamentController';
import { RosterController } from '@/controllers/rosterController';
import { TeamController } from '@/controllers/teamController';
import { adminMiddleware, superadminMiddleware } from '@/middleware/auth';

export const tournamentRoutes = Router();

// Public reads (spectator mode) — anyone can view tournament data + leaderboards.
tournamentRoutes.get('/', TournamentController.list);
tournamentRoutes.get('/active', TournamentController.getActive);
tournamentRoutes.get('/:tournamentId/leaderboard', LeaderboardController.get);
tournamentRoutes.get('/:tournamentId/team-standings', LeaderboardController.getTeamStandings);
tournamentRoutes.get('/:tournamentId/roster', RosterController.list);
tournamentRoutes.get('/:tournamentId/teams', TeamController.list);
tournamentRoutes.get(
  '/:tournamentId/events/:eventId/matchups',
  TeamController.listMatchups
);
tournamentRoutes.get('/:id', TournamentController.getById);

// Admin-only writes.
tournamentRoutes.post('/', adminMiddleware, TournamentController.create);
tournamentRoutes.patch('/:id/status', adminMiddleware, TournamentController.updateStatus);

// Superadmin-only writes (roster, teams, matchups).
tournamentRoutes.put(
  '/:tournamentId/roster',
  superadminMiddleware,
  RosterController.replace
);
tournamentRoutes.put(
  '/:tournamentId/teams',
  superadminMiddleware,
  TeamController.replace
);
tournamentRoutes.put(
  '/:tournamentId/events/:eventId/matchups',
  superadminMiddleware,
  TeamController.replaceMatchups
);
