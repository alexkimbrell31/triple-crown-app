import { Router } from 'express';
import { TournamentController } from '@/controllers/tournamentController';
import { adminMiddleware, authMiddleware } from '@/middleware/auth';

export const tournamentRoutes = Router();

tournamentRoutes.get('/', authMiddleware, TournamentController.list);
tournamentRoutes.get('/:id', authMiddleware, TournamentController.getById);
tournamentRoutes.post('/', adminMiddleware, TournamentController.create);
tournamentRoutes.patch('/:id/status', adminMiddleware, TournamentController.updateStatus);
