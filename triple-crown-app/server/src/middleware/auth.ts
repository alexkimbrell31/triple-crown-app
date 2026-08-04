import { Request, Response, NextFunction } from 'express';
import { authService } from '@/services/authService';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.cookies?.accessToken;

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  const payload = authService.verifyAccessToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }

  req.user = {
    id: payload.id,
    email: payload.email,
    role: payload.role,
  };

  next();
}

export function adminMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  authMiddleware(req, res, () => {
    if (req.user?.role !== 'admin' && req.user?.role !== 'superadmin') {
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }
    next();
  });
}

export function superadminMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  authMiddleware(req, res, () => {
    if (req.user?.role !== 'superadmin') {
      return res.status(403).json({ error: 'Forbidden: Superadmin access required' });
    }
    next();
  });
}

/**
 * Authorizes the request if the caller is an admin OR the caller's user id matches the
 * `playerId` supplied on the request (checked in body first, then query, then params).
 */
export function selfOrAdminMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  authMiddleware(req, res, () => {
    const role = req.user?.role;
    if (role === 'admin' || role === 'superadmin') {
      return next();
    }

    const targetPlayerId =
      (req.body as { playerId?: string } | undefined)?.playerId ??
      (req.query.playerId as string | undefined) ??
      req.params.playerId;

    if (!targetPlayerId) {
      return res.status(400).json({ error: 'playerId is required' });
    }

    if (req.user?.id !== targetPlayerId) {
      return res.status(403).json({ error: 'Forbidden: can only modify your own scores' });
    }

    next();
  });
}

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  console.error('Error:', err);
  void next;

  if (err.status) {
    return res.status(err.status).json({ error: err.message });
  }

  res.status(500).json({ error: 'Internal server error' });
}
