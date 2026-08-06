import { Router } from 'express';
import { UserController } from '@/controllers/userController';
import { adminMiddleware, authMiddleware, superadminMiddleware } from '@/middleware/auth';

export const userRoutes = Router();

userRoutes.get('/', authMiddleware, UserController.list);
userRoutes.get('/:id', authMiddleware, UserController.getById);
userRoutes.patch('/:id', adminMiddleware, UserController.update);
userRoutes.patch('/:id/role', superadminMiddleware, UserController.updateRole);
userRoutes.post('/:id/reset-password', superadminMiddleware, UserController.resetPassword);
