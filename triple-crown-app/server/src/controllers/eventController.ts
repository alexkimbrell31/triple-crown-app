import { Request, Response } from 'express';
import { EventStatus, EventType } from '@/types';
import { eventService } from '@/services/eventService';

export class EventController {
  static getById(req: Request, res: Response): void {
    try {
      const { id } = req.params;
      const event = eventService.getEventById(id);
      if (!event) {
        res.status(404).json({ error: 'Event not found' });
        return;
      }

      res.json({ event });
    } catch (error) {
      res.status(500).json({ error: 'Failed to get event', details: (error as Error).message });
    }
  }

  static listByTournament(req: Request, res: Response): void {
    try {
      const { tournamentId } = req.params;
      const events = eventService.getEventsByTournament(tournamentId);
      res.json({ events });
    } catch (error) {
      res.status(500).json({ error: 'Failed to list events', details: (error as Error).message });
    }
  }

  static create(req: Request, res: Response): void {
    try {
      const { tournamentId } = req.params;
      const { type, name, order, coursePar, status, holePars } = req.body as {
        type?: EventType;
        name?: string;
        order?: number;
        coursePar?: number;
        status?: EventStatus;
        holePars?: number[];
      };

      if (!type || !name || typeof order !== 'number' || typeof coursePar !== 'number') {
        res.status(400).json({ error: 'type, name, numeric order, and numeric coursePar are required' });
        return;
      }

      const event = eventService.createEvent(
        tournamentId,
        type,
        name,
        order,
        coursePar,
        status ?? 'pending',
        Array.isArray(holePars) ? holePars.map(Number) : []
      );

      res.status(201).json({ event });
    } catch (error) {
      res.status(500).json({ error: 'Failed to create event', details: (error as Error).message });
    }
  }

  static updateStatus(req: Request, res: Response): void {
    try {
      const { id } = req.params;
      const { status } = req.body as { status?: EventStatus };

      if (!status) {
        res.status(400).json({ error: 'status is required' });
        return;
      }

      const event = eventService.updateEventStatus(id, status);
      if (!event) {
        res.status(404).json({ error: 'Event not found' });
        return;
      }

      res.json({ event });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update event status', details: (error as Error).message });
    }
  }
}
