import { Request, Response } from 'express';
import { userService, UpdateSelfError } from '@/services/userService';

export class UserController {
  static list(req: Request, res: Response): void {
    try {
      const users = userService.getAllUsers().map(user => ({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      }));

      res.json({ users });
    } catch (error) {
      res.status(500).json({ error: 'Failed to list users', details: (error as Error).message });
    }
  }

  static getById(req: Request, res: Response): void {
    try {
      const { id } = req.params;
      const user = userService.getUserById(id);

      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to load user', details: (error as Error).message });
    }
  }

  static update(req: Request, res: Response): void {
    try {
      const { id } = req.params;
      const { email, name, role } = req.body as {
        email?: string;
        name?: string;
        role?: 'player' | 'admin';
      };

      const user = userService.updateUser(id, { email, name, role });
      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update user', details: (error as Error).message });
    }
  }

  static async resetPassword(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { newPassword } = req.body as { newPassword?: string };

      if (!newPassword) {
        res.status(400).json({ error: 'newPassword is required' });
        return;
      }

      const user = await userService.resetUserPassword(id, newPassword);
      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      });
    } catch (error) {
      if (error instanceof UpdateSelfError) {
        res.status(error.status).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: 'Failed to reset password', details: (error as Error).message });
    }
  }
}
