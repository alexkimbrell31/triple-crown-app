import { Request, Response } from 'express';
import { AuthRequest } from '@/middleware/auth';
import { scoreService } from '@/services/scoreService';
import { EventQueries } from '@/db/queries';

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

  static getRound(req: Request, res: Response): void {
    try {
      const tournamentId = (req.query.tournamentId as string | undefined) ?? '';
      const eventId = (req.query.eventId as string | undefined) ?? '';
      const playerId = (req.query.playerId as string | undefined) ?? '';

      if (!tournamentId || !eventId || !playerId) {
        res.status(400).json({ error: 'tournamentId, eventId, and playerId query params are required' });
        return;
      }

      const round = scoreService.getRound(tournamentId, eventId, playerId);
      res.json(round);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get round', details: (error as Error).message });
    }
  }

  static upsertHole(req: AuthRequest, res: Response): void {
    try {
      const { tournamentId, eventId, playerId, holeNumber, strokes } = req.body as {
        tournamentId?: string;
        eventId?: string;
        playerId?: string;
        holeNumber?: number;
        strokes?: number;
      };

      if (
        !tournamentId ||
        !eventId ||
        !playerId ||
        typeof holeNumber !== 'number' ||
        typeof strokes !== 'number'
      ) {
        res.status(400).json({
          error: 'tournamentId, eventId, playerId, numeric holeNumber, and numeric strokes are required',
        });
        return;
      }

      const event = EventQueries.getEventById(eventId);
      const maxHole = event?.holePars.length || 18;
      if (holeNumber < 1 || holeNumber > maxHole) {
        res.status(400).json({ error: `holeNumber must be between 1 and ${maxHole}` });
        return;
      }

      if (strokes < 1 || strokes > 20 || !Number.isInteger(strokes)) {
        res.status(400).json({ error: 'strokes must be a positive integer no greater than 20' });
        return;
      }

      const createdBy = req.user?.id;
      if (!createdBy) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }

      const round = scoreService.upsertHole(
        tournamentId,
        eventId,
        playerId,
        holeNumber,
        strokes,
        createdBy
      );
      res.json(round);
    } catch (error) {
      res.status(500).json({ error: 'Failed to upsert hole score', details: (error as Error).message });
    }
  }

  static deleteHole(req: AuthRequest, res: Response): void {
    try {
      const { tournamentId, eventId, playerId, holeNumber } = req.body as {
        tournamentId?: string;
        eventId?: string;
        playerId?: string;
        holeNumber?: number;
      };

      if (!tournamentId || !eventId || !playerId || typeof holeNumber !== 'number') {
        res.status(400).json({
          error: 'tournamentId, eventId, playerId, and numeric holeNumber are required',
        });
        return;
      }

      const round = scoreService.deleteHole(tournamentId, eventId, playerId, holeNumber);
      res.json(round);
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete hole score', details: (error as Error).message });
    }
  }
}
