import { Request, Response } from 'express';
import { rosterService, ServiceError } from '@/services/rosterService';

export class RosterController {
  static list(req: Request, res: Response): void {
    try {
      const { tournamentId } = req.params;
      const userIds = rosterService.listRoster(tournamentId);
      res.json({ userIds });
    } catch (error) {
      handleError(res, error, 'Failed to list roster');
    }
  }

  static replace(req: Request, res: Response): void {
    try {
      const { tournamentId } = req.params;
      const { userIds } = req.body as { userIds?: unknown };
      if (!Array.isArray(userIds) || !userIds.every(v => typeof v === 'string')) {
        res.status(400).json({ error: 'userIds must be an array of strings' });
        return;
      }
      const saved = rosterService.setRoster(tournamentId, userIds as string[]);
      res.json({ userIds: saved });
    } catch (error) {
      handleError(res, error, 'Failed to update roster');
    }
  }
}

function handleError(res: Response, error: unknown, fallback: string): void {
  if (error instanceof ServiceError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  res.status(500).json({ error: fallback, details: (error as Error).message });
}
