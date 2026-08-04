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

  static updateCourse(req: Request, res: Response): void {
    try {
      const { id } = req.params;
      const existing = eventService.getEventById(id);
      if (!existing) {
        res.status(404).json({ error: 'Event not found' });
        return;
      }

      const body = req.body as {
        name?: unknown;
        holePars?: unknown;
        holeYardages?: unknown;
        holeStrokeIndex?: unknown;
        holeDescriptions?: unknown;
        holePhotoUrls?: unknown;
      };

      const name = typeof body.name === 'string' ? body.name.trim() : '';
      if (!name) {
        res.status(400).json({ error: 'name is required' });
        return;
      }

      if (!Array.isArray(body.holePars)) {
        res.status(400).json({ error: 'holePars must be an array' });
        return;
      }
      const holePars = body.holePars.map(v => Number(v));
      const n = holePars.length;
      if (n < 1 || n > 36) {
        res.status(400).json({ error: 'holePars length must be between 1 and 36' });
        return;
      }
      if (holePars.some(v => !Number.isFinite(v) || !Number.isInteger(v) || v < 1)) {
        res.status(400).json({ error: 'Every hole par must be a positive integer' });
        return;
      }

      const parseOptionalArray = <T>(
        raw: unknown,
        field: string,
        transform: (v: unknown, idx: number) => T | { error: string }
      ): T[] | undefined | { error: string } => {
        if (raw === undefined || raw === null) return undefined;
        if (!Array.isArray(raw)) return { error: `${field} must be an array` };
        if (raw.length !== n) {
          return { error: `${field} length must match holePars length (${n})` };
        }
        const out: T[] = [];
        for (let i = 0; i < raw.length; i++) {
          const result = transform(raw[i], i);
          if (result && typeof result === 'object' && 'error' in (result as any)) {
            return result as { error: string };
          }
          out.push(result as T);
        }
        return out;
      };

      const yardages = parseOptionalArray<number | null>(
        body.holeYardages,
        'holeYardages',
        (v, i) => {
          if (v === null || v === '' || v === undefined) return null;
          const num = Number(v);
          if (!Number.isFinite(num) || num < 0) {
            return { error: `holeYardages[${i}] must be a non-negative number` };
          }
          return num;
        }
      );
      if (yardages && typeof yardages === 'object' && 'error' in (yardages as any)) {
        res.status(400).json({ error: (yardages as any).error });
        return;
      }

      const strokeIndex = parseOptionalArray<number | null>(
        body.holeStrokeIndex,
        'holeStrokeIndex',
        (v, i) => {
          if (v === null || v === '' || v === undefined) return null;
          const num = Number(v);
          if (!Number.isInteger(num) || num < 1 || num > n) {
            return { error: `holeStrokeIndex[${i}] must be an integer between 1 and ${n}` };
          }
          return num;
        }
      );
      if (strokeIndex && typeof strokeIndex === 'object' && 'error' in (strokeIndex as any)) {
        res.status(400).json({ error: (strokeIndex as any).error });
        return;
      }
      if (Array.isArray(strokeIndex)) {
        const seen = new Set<number>();
        for (const v of strokeIndex) {
          if (v === null) continue;
          if (seen.has(v)) {
            res.status(400).json({ error: 'holeStrokeIndex values must be unique' });
            return;
          }
          seen.add(v);
        }
      }

      const descriptions = parseOptionalArray<string>(
        body.holeDescriptions,
        'holeDescriptions',
        v => (typeof v === 'string' ? v : '')
      );
      if (descriptions && typeof descriptions === 'object' && 'error' in (descriptions as any)) {
        res.status(400).json({ error: (descriptions as any).error });
        return;
      }

      const photoUrls = parseOptionalArray<string>(
        body.holePhotoUrls,
        'holePhotoUrls',
        (v, i) => {
          if (typeof v !== 'string' || v.length === 0) return '';
          try {
            const url = new URL(v);
            if (url.protocol !== 'http:' && url.protocol !== 'https:') {
              return { error: `holePhotoUrls[${i}] must be an http(s) URL` };
            }
            return v;
          } catch {
            return { error: `holePhotoUrls[${i}] must be a valid URL` };
          }
        }
      );
      if (photoUrls && typeof photoUrls === 'object' && 'error' in (photoUrls as any)) {
        res.status(400).json({ error: (photoUrls as any).error });
        return;
      }

      const event = eventService.updateEventCourse(id, {
        name,
        holePars,
        holeYardages: yardages as (number | null)[] | undefined,
        holeStrokeIndex: strokeIndex as (number | null)[] | undefined,
        holeDescriptions: descriptions as string[] | undefined,
        holePhotoUrls: photoUrls as string[] | undefined,
      });

      if (!event) {
        res.status(404).json({ error: 'Event not found' });
        return;
      }

      res.json({ event });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update event course', details: (error as Error).message });
    }
  }
}
