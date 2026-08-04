import { Router } from 'express';
import { EventController } from '@/controllers/eventController';
import { adminMiddleware, authMiddleware } from '@/middleware/auth';

export const eventRoutes = Router();

eventRoutes.get('/:id', authMiddleware, EventController.getById);
eventRoutes.get('/tournament/:tournamentId', authMiddleware, EventController.listByTournament);
eventRoutes.post('/tournament/:tournamentId', adminMiddleware, EventController.create);
eventRoutes.patch('/:id/status', adminMiddleware, EventController.updateStatus);
eventRoutes.patch('/:id/course', adminMiddleware, EventController.updateCourse);
