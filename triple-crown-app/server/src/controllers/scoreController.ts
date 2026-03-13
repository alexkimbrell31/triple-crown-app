import { Request, Response } from 'express';
import { AuthRequest } from '@/middleware/auth';
import { scoreService } from '@/services/scoreService';

export class ScoreController {
  static listByTournament(req: Request, res: Response): void {
    try {
      const { tournamentId } = req.params;
      const scores = scoreService.getScoresByTournament(tournamentId);
      res.json({ scores });
    } catch (error) {
      res.status(500).json({ error: 'Failed to list tournament scores', details: (error as Error).message });
    }
  }

  static listByEvent(req: Request, res: Response): void {
    try {
      const { eventId } = req.params;
      const scores = scoreService.getScoresByEvent(eventId);
      res.json({ scores });
    } catch (error) {
      res.status(500).json({ error: 'Failed to list event scores', details: (error as Error).message });
    }
  }

  static upsert(req: AuthRequest, res: Response): void {
    try {
      const { tournamentId, eventId, playerId, score } = req.body as {
        tournamentId?: string;
        eventId?: string;
        playerId?: string;
        score?: number;
      };

      if (!tournamentId || !eventId || !playerId || typeof score !== 'number') {
        res.status(400).json({ error: 'tournamentId, eventId, playerId, and numeric score are required' });
        return;
      }

      const createdBy = req.user?.id;
      if (!createdBy) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const upserted = scoreService.upsertScore(tournamentId, eventId, playerId, score, createdBy);
      res.json({ score: upserted });
    } catch (error) {
      res.status(500).json({ error: 'Failed to upsert score', details: (error as Error).message });
    }
  }

  static delete(req: Request, res: Response): void {
    try {
      const { id } = req.params;
      const deleted = scoreService.deleteScore(id);
      if (!deleted) {
        res.status(404).json({ error: 'Score not found' });
        return;
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete score', details: (error as Error).message });
    }
  }
}
