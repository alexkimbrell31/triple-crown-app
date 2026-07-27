import { Router } from 'express';
import { UserController } from '@/controllers/userController';
import { adminMiddleware, authMiddleware } from '@/middleware/auth';

export const userRoutes = Router();

userRoutes.get('/', authMiddleware, UserController.list);
userRoutes.get('/:id', authMiddleware, UserController.getById);
userRoutes.patch('/:id', adminMiddleware, UserController.update);
