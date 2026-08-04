import { Request, Response } from 'express';
import { EventType } from '@/types';
import { leaderboardService } from '@/services/leaderboardService';

const VALID_EVENT_TYPES: readonly EventType[] = ['disc-golf', 'golf', 'putt-putt'];

function isEventType(value: string): value is EventType {
  return (VALID_EVENT_TYPES as readonly string[]).includes(value);
}

export class LeaderboardController {
  static get(req: Request, res: Response): void {
    try {
      const { tournamentId } = req.params;

      if (!leaderboardService.tournamentExists(tournamentId)) {
        res.status(404).json({ error: 'Tournament not found' });
        return;
      }

      const eventParam = req.query.event;

      if (eventParam === undefined || eventParam === '' || eventParam === 'overall') {
        res.json(leaderboardService.getOverallLeaderboard(tournamentId));
        return;
      }

      if (typeof eventParam !== 'string' || !isEventType(eventParam)) {
        res.status(400).json({
          error: `Invalid event type. Expected one of: overall, ${VALID_EVENT_TYPES.join(', ')}`,
        });
        return;
      }

      const event = leaderboardService.resolveEvent(tournamentId, eventParam);
      if (!event) {
        res.status(404).json({ error: `Event '${eventParam}' not found on tournament` });
        return;
      }

      res.json(leaderboardService.getEventLeaderboard(tournamentId, event));
    } catch (error) {
      res.status(500).json({
        error: 'Failed to get leaderboard',
        details: (error as Error).message,
      });
    }
  }

  static getTeamStandings(req: Request, res: Response): void {
    try {
      const { tournamentId } = req.params;

      if (!leaderboardService.tournamentExists(tournamentId)) {
        res.status(404).json({ error: 'Tournament not found' });
        return;
      }

      const standings = leaderboardService.getTeamStandings(tournamentId);
      if (!standings) {
        res.json({ standings: null });
        return;
      }
      res.json({ standings });
    } catch (error) {
      res.status(500).json({
        error: 'Failed to get team standings',
        details: (error as Error).message,
      });
    }
  }
}
