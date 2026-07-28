import { Router } from 'express';
import { ScoreController } from '@/controllers/scoreController';
import { adminMiddleware, authMiddleware } from '@/middleware/auth';

export const scoreRoutes = Router();

// Public reads (spectator mode).
scoreRoutes.get('/round', ScoreController.getRound);
scoreRoutes.get('/tournament/:tournamentId', ScoreController.listByTournament);
scoreRoutes.get('/event/:eventId', ScoreController.listByEvent);

// Any authenticated user may enter/edit a score for any player. `createdBy` is recorded
// on each write, providing an audit trail.
scoreRoutes.put('/hole', authMiddleware, ScoreController.upsertHole);
scoreRoutes.delete('/hole', authMiddleware, ScoreController.deleteHole);
scoreRoutes.put('/', adminMiddleware, ScoreController.upsert);
scoreRoutes.delete('/:id', adminMiddleware, ScoreController.delete);
