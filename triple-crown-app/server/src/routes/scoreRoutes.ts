import { Router } from 'express';
import { ScoreController } from '@/controllers/scoreController';
import { adminMiddleware, authMiddleware } from '@/middleware/auth';

export const scoreRoutes = Router();

scoreRoutes.get('/tournament/:tournamentId', authMiddleware, ScoreController.listByTournament);
scoreRoutes.get('/event/:eventId', authMiddleware, ScoreController.listByEvent);
scoreRoutes.put('/', adminMiddleware, ScoreController.upsert);
scoreRoutes.delete('/:id', adminMiddleware, ScoreController.delete);
