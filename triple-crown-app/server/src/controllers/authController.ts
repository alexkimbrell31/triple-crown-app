import { Request, Response } from 'express';
import { UserQueries } from '@/db/queries';
import { authService } from '@/services/authService';
import { userService, UpdateSelfError } from '@/services/userService';
import { AuthRequest } from '@/middleware/auth';

export class AuthController {
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { email, password, name, role } = req.body as {
        email?: string;
        password?: string;
        name?: string;
        role?: 'player' | 'admin' | 'superadmin';
      };

      if (!email || !password || !name) {
        res.status(400).json({ error: 'email, password, and name are required' });
        return;
      }

      const existing = UserQueries.getUserByEmail(email);
      if (existing) {
        res.status(409).json({ error: 'User already exists' });
        return;
      }

      const passwordHash = await authService.hashPassword(password);
      const user = UserQueries.createUser(email, passwordHash, name, role);
      const { accessToken, refreshToken } = authService.generateTokens(user);

      res.cookie('accessToken', accessToken, authService.getAccessCookieOptions());
      res.cookie('refreshToken', refreshToken, authService.getRefreshCookieOptions());

      res.status(201).json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to register user', details: (error as Error).message });
    }
  }

  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body as { email?: string; password?: string };

      if (!email || !password) {
        res.status(400).json({ error: 'email and password are required' });
        return;
      }

      const user = UserQueries.getUserByEmail(email);
      if (!user) {
        res.status(401).json({ error: 'Invalid credentials' });
        return;
      }

      const valid = await authService.verifyPassword(password, user.passwordHash);
      if (!valid) {
        res.status(401).json({ error: 'Invalid credentials' });
        return;
      }

      const { accessToken, refreshToken } = authService.generateTokens(user);
      res.cookie('accessToken', accessToken, authService.getAccessCookieOptions());
      res.cookie('refreshToken', refreshToken, authService.getRefreshCookieOptions());

      res.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to login', details: (error as Error).message });
    }
  }

  static refresh(req: Request, res: Response): void {
    try {
      const refreshToken = req.cookies?.refreshToken as string | undefined;
      if (!refreshToken) {
        res.status(401).json({ error: 'Refresh token missing' });
        return;
      }

      const payload = authService.verifyRefreshToken(refreshToken);
      if (!payload) {
        res.status(401).json({ error: 'Invalid refresh token' });
        return;
      }

      const user = UserQueries.getUserById(payload.id);
      if (!user) {
        res.status(401).json({ error: 'User not found' });
        return;
      }

      const tokens = authService.generateTokens(user);
      res.cookie('accessToken', tokens.accessToken, authService.getAccessCookieOptions());
      res.cookie('refreshToken', tokens.refreshToken, authService.getRefreshCookieOptions());

      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to refresh token', details: (error as Error).message });
    }
  }

  static logout(req: Request, res: Response): void {
    const clearOptions = authService.getClearCookieOptions();
    res.clearCookie('accessToken', clearOptions);
    res.clearCookie('refreshToken', clearOptions);
    res.json({ ok: true });
  }

  static me(req: AuthRequest, res: Response): void {
    try {
      if (!req.user?.id) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const user = UserQueries.getUserById(req.user.id);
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
        },
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to load profile', details: (error as Error).message });
    }
  }

  static async updateMe(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.id) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const { name, currentPassword, newPassword } = req.body as {
        name?: string;
        currentPassword?: string;
        newPassword?: string;
      };

      const updated = await userService.updateSelf(req.user.id, {
        name,
        currentPassword,
        newPassword,
      });

      if (!updated) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.json({
        user: {
          id: updated.id,
          email: updated.email,
          name: updated.name,
          role: updated.role,
        },
      });
    } catch (error) {
      if (error instanceof UpdateSelfError) {
        res.status(error.status).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: 'Failed to update profile', details: (error as Error).message });
    }
  }
}
