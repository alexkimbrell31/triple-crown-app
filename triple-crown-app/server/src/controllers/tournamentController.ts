import { Request, Response } from 'express';
import { EventStatus, EventType, TournamentStatus } from '@/types';
import { tournamentService } from '@/services/tournamentService';

export class TournamentController {
  static list(req: Request, res: Response): void {
    try {
      const yearQuery = req.query.year as string | undefined;
      const year = yearQuery ? Number(yearQuery) : undefined;

      const tournaments = tournamentService.getTournaments(year);

      res.json({ tournaments });
    } catch (error) {
      res.status(500).json({ error: 'Failed to list tournaments', details: (error as Error).message });
    }
  }

  static getActive(_req: Request, res: Response): void {
    try {
      const { tournament, events } = tournamentService.getActiveTournament();
      if (!tournament) {
        res.status(404).json({ error: 'No active tournament' });
        return;
      }
      res.json({ tournament, events });
    } catch (error) {
      res.status(500).json({ error: 'Failed to get active tournament', details: (error as Error).message });
    }
  }

  static getById(req: Request, res: Response): void {
    try {
      const { id } = req.params;
      const { tournament, events } = tournamentService.getTournamentWithEvents(id);

      if (!tournament) {
        res.status(404).json({ error: 'Tournament not found' });
        return;
      }

      res.json({ tournament, events });
    } catch (error) {
      res.status(500).json({ error: 'Failed to get tournament', details: (error as Error).message });
    }
  }

  static create(req: Request, res: Response): void {
    try {
      const { name, year, date, location, status, events } = req.body as {
        name?: string;
        year?: number;
        date?: string;
        location?: string;
        status?: TournamentStatus;
        events?: Array<{
          type: EventType;
          name: string;
          order: number;
          coursePar: number;
          status?: EventStatus;
          holePars?: number[];
        }>;
      };

      if (!name || !year || !date || !location) {
        res.status(400).json({ error: 'name, year, date, and location are required' });
        return;
      }

      const created = tournamentService.createTournamentWithEvents({
        name,
        year: Number(year),
        date,
        location,
        status: status ?? 'planning',
        events: Array.isArray(events)
          ? events.map(event => ({
              type: event.type,
              name: event.name,
              order: Number(event.order),
              coursePar: Number(event.coursePar),
              status: event.status ?? 'pending',
              holePars: Array.isArray(event.holePars) ? event.holePars.map(Number) : [],
            }))
          : [],
      });

      res.status(201).json(created);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create tournament', details: (error as Error).message });
    }
  }

  static updateStatus(req: Request, res: Response): void {
    try {
      const { id } = req.params;
      const { status } = req.body as { status?: TournamentStatus };

      if (!status) {
        res.status(400).json({ error: 'status is required' });
        return;
      }

      const tournament = tournamentService.updateTournamentStatus(id, status);
      if (!tournament) {
        res.status(404).json({ error: 'Tournament not found' });
        return;
      }

      res.json({ tournament });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update tournament status', details: (error as Error).message });
    }
  }
}
