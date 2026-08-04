import { Request, Response } from 'express';
import { teamService, TeamInputPayload, MatchupInputPayload } from '@/services/teamService';
import { ServiceError } from '@/services/rosterService';
import { MatchupFormat } from '@/types';

export class TeamController {
  static list(req: Request, res: Response): void {
    try {
      const { tournamentId } = req.params;
      const teams = teamService.listTeams(tournamentId);
      res.json({ teams });
    } catch (error) {
      handleError(res, error, 'Failed to list teams');
    }
  }

  static replace(req: Request, res: Response): void {
    try {
      const { tournamentId } = req.params;
      const parsed = parseTeamsBody(req.body);
      if ('error' in parsed) {
        res.status(400).json({ error: parsed.error });
        return;
      }
      const saved = teamService.setTeams(tournamentId, parsed.teams);
      res.json({ teams: saved });
    } catch (error) {
      handleError(res, error, 'Failed to update teams');
    }
  }

  static listMatchups(req: Request, res: Response): void {
    try {
      const { tournamentId, eventId } = req.params;
      const matchups = teamService.listMatchupsForEvent(eventId, tournamentId);
      res.json({ matchups });
    } catch (error) {
      handleError(res, error, 'Failed to list matchups');
    }
  }

  static replaceMatchups(req: Request, res: Response): void {
    try {
      const { tournamentId, eventId } = req.params;
      const parsed = parseMatchupsBody(req.body);
      if ('error' in parsed) {
        res.status(400).json({ error: parsed.error });
        return;
      }
      const saved = teamService.setMatchupsForEvent(tournamentId, eventId, parsed.matchups);
      res.json({ matchups: saved });
    } catch (error) {
      handleError(res, error, 'Failed to update matchups');
    }
  }
}

function parseTeamsBody(body: unknown):
  | { teams: TeamInputPayload[] }
  | { error: string } {
  if (!body || typeof body !== 'object') return { error: 'Request body is required' };
  const { teams } = body as { teams?: unknown };
  if (!Array.isArray(teams)) return { error: 'teams must be an array' };
  const parsed: TeamInputPayload[] = [];
  for (const raw of teams) {
    if (!raw || typeof raw !== 'object') return { error: 'each team must be an object' };
    const { id, name, color, memberIds } = raw as Record<string, unknown>;
    if (typeof name !== 'string') return { error: 'team.name must be a string' };
    if (typeof color !== 'string') return { error: 'team.color must be a string' };
    if (!Array.isArray(memberIds) || !memberIds.every(v => typeof v === 'string')) {
      return { error: 'team.memberIds must be an array of strings' };
    }
    parsed.push({
      id: typeof id === 'string' ? id : undefined,
      name,
      color,
      memberIds: memberIds as string[],
    });
  }
  return { teams: parsed };
}

function parseMatchupsBody(body: unknown):
  | { matchups: MatchupInputPayload[] }
  | { error: string } {
  if (!body || typeof body !== 'object') return { error: 'Request body is required' };
  const { matchups } = body as { matchups?: unknown };
  if (!Array.isArray(matchups)) return { error: 'matchups must be an array' };
  const parsed: MatchupInputPayload[] = [];
  for (const raw of matchups) {
    if (!raw || typeof raw !== 'object') return { error: 'each matchup must be an object' };
    const { matchupNumber, format, teamAPlayerIds, teamBPlayerIds } =
      raw as Record<string, unknown>;
    if (typeof matchupNumber !== 'number' || !Number.isFinite(matchupNumber)) {
      return { error: 'matchup.matchupNumber must be a number' };
    }
    if (format !== '2v2-best-ball' && format !== '1v1') {
      return { error: 'matchup.format must be "2v2-best-ball" or "1v1"' };
    }
    if (!Array.isArray(teamAPlayerIds) || !teamAPlayerIds.every(v => typeof v === 'string')) {
      return { error: 'matchup.teamAPlayerIds must be an array of strings' };
    }
    if (!Array.isArray(teamBPlayerIds) || !teamBPlayerIds.every(v => typeof v === 'string')) {
      return { error: 'matchup.teamBPlayerIds must be an array of strings' };
    }
    parsed.push({
      matchupNumber,
      format: format as MatchupFormat,
      teamAPlayerIds: teamAPlayerIds as string[],
      teamBPlayerIds: teamBPlayerIds as string[],
    });
  }
  return { matchups: parsed };
}

function handleError(res: Response, error: unknown, fallback: string): void {
  if (error instanceof ServiceError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  res.status(500).json({ error: fallback, details: (error as Error).message });
}
