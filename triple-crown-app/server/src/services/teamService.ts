import {
  EventQueries,
  MatchupQueries,
  RosterQueries,
  TeamQueries,
  TournamentQueries,
} from '@/db/queries';
import { TeamWithMembers, MatchupFormat, EventType } from '@/types';
import { MatchupUpsertInput } from '@/db/queries/matchupQueries';
import { ServiceError } from '@/services/rosterService';

export interface TeamInputPayload {
  id?: string;
  name: string;
  color: string;
  memberIds: string[];
}

export interface MatchupInputPayload {
  matchupNumber: number;
  format: MatchupFormat;
  teamAPlayerIds: string[];
  teamBPlayerIds: string[];
}

/** Regex for a `#rrggbb` hex color. */
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const EXPECTED_TEAM_COUNT = 2;
const EXPECTED_TEAM_SIZE = 6;

/** Matchup counts and format per event type. */
const MATCHUP_SPEC: Record<EventType, { count: number; format: MatchupFormat; playersPerSide: number }> = {
  golf: { count: 3, format: '2v2-best-ball', playersPerSide: 2 },
  'disc-golf': { count: 3, format: '2v2-best-ball', playersPerSide: 2 },
  'putt-putt': { count: 6, format: '1v1', playersPerSide: 1 },
};

export class TeamService {
  listTeams(tournamentId: string): TeamWithMembers[] {
    if (!TournamentQueries.getTournamentById(tournamentId)) {
      throw new ServiceError(404, 'Tournament not found');
    }
    return TeamQueries.listWithMembers(tournamentId);
  }

  /**
   * Replaces the two teams for a tournament. Enforces:
   * - Tournament exists.
   * - Exactly two teams.
   * - Each team has exactly 6 members.
   * - Each color is a valid hex string.
   * - No player appears on both teams.
   * - Every member is in the tournament roster.
   */
  setTeams(tournamentId: string, teams: TeamInputPayload[]): TeamWithMembers[] {
    if (!TournamentQueries.getTournamentById(tournamentId)) {
      throw new ServiceError(404, 'Tournament not found');
    }

    if (teams.length !== EXPECTED_TEAM_COUNT) {
      throw new ServiceError(
        400,
        `Expected exactly ${EXPECTED_TEAM_COUNT} teams, received ${teams.length}`
      );
    }

    const seenPlayers = new Set<string>();
    const rosterIds = new Set(RosterQueries.listUserIds(tournamentId));

    for (const team of teams) {
      if (!team.name || team.name.trim().length === 0) {
        throw new ServiceError(400, 'Team name is required');
      }
      if (!HEX_COLOR_RE.test(team.color)) {
        throw new ServiceError(400, `Team color must be a #rrggbb hex string (got "${team.color}")`);
      }
      if (team.memberIds.length !== EXPECTED_TEAM_SIZE) {
        throw new ServiceError(
          400,
          `Team "${team.name}" must have exactly ${EXPECTED_TEAM_SIZE} members (got ${team.memberIds.length})`
        );
      }
      const unique = new Set(team.memberIds);
      if (unique.size !== team.memberIds.length) {
        throw new ServiceError(400, `Team "${team.name}" contains duplicate members`);
      }
      for (const uid of team.memberIds) {
        if (!rosterIds.has(uid)) {
          throw new ServiceError(
            400,
            `Player ${uid} is not in the tournament roster; add them to the roster first`
          );
        }
        if (seenPlayers.has(uid)) {
          throw new ServiceError(400, `Player ${uid} appears on more than one team`);
        }
        seenPlayers.add(uid);
      }
    }

    return TeamQueries.replaceTeams(tournamentId, teams);
  }

  listMatchupsForEvent(eventId: string, tournamentId: string) {
    const teams = TeamQueries.listByTournament(tournamentId);
    const teamAId = teams[0]?.id;
    return MatchupQueries.listByEventWithPlayers(eventId, teamAId);
  }

  /**
   * Replaces the matchups for a single event. Enforces:
   * - Event exists on the tournament.
   * - Correct matchup count for the sport (3 for golf/disc-golf, 6 for putt-putt).
   * - Each matchup has the right number of players on each side.
   * - All players are on the correct team (Team A / Team B) via team_members.
   * - No player is used more than once across matchups for this event.
   * - Exactly two teams exist on the tournament (otherwise we can't split A/B).
   */
  setMatchupsForEvent(
    tournamentId: string,
    eventId: string,
    matchups: MatchupInputPayload[]
  ) {
    if (!TournamentQueries.getTournamentById(tournamentId)) {
      throw new ServiceError(404, 'Tournament not found');
    }
    const event = EventQueries.getEventById(eventId);
    if (!event || event.tournamentId !== tournamentId) {
      throw new ServiceError(404, 'Event not found on this tournament');
    }

    const teams = TeamQueries.listByTournament(tournamentId);
    if (teams.length !== EXPECTED_TEAM_COUNT) {
      throw new ServiceError(
        400,
        'Set up two teams before configuring matchups'
      );
    }
    const [teamA, teamB] = teams;
    const teamAMembers = new Set(TeamQueries.listMembers(teamA.id));
    const teamBMembers = new Set(TeamQueries.listMembers(teamB.id));

    const spec = MATCHUP_SPEC[event.type];
    if (matchups.length !== spec.count) {
      throw new ServiceError(
        400,
        `${event.name} requires exactly ${spec.count} matchups (got ${matchups.length})`
      );
    }

    const usedTeamA = new Set<string>();
    const usedTeamB = new Set<string>();
    const seenNumbers = new Set<number>();

    const upsertInputs: MatchupUpsertInput[] = matchups.map(m => {
      if (m.format !== spec.format) {
        throw new ServiceError(
          400,
          `${event.name} matchups must use format "${spec.format}" (got "${m.format}")`
        );
      }
      if (seenNumbers.has(m.matchupNumber)) {
        throw new ServiceError(400, `Duplicate matchup number ${m.matchupNumber}`);
      }
      seenNumbers.add(m.matchupNumber);

      if (m.teamAPlayerIds.length !== spec.playersPerSide) {
        throw new ServiceError(
          400,
          `Matchup ${m.matchupNumber}: Team A must have ${spec.playersPerSide} player(s)`
        );
      }
      if (m.teamBPlayerIds.length !== spec.playersPerSide) {
        throw new ServiceError(
          400,
          `Matchup ${m.matchupNumber}: Team B must have ${spec.playersPerSide} player(s)`
        );
      }

      for (const uid of m.teamAPlayerIds) {
        if (!teamAMembers.has(uid)) {
          throw new ServiceError(
            400,
            `Matchup ${m.matchupNumber}: player ${uid} is not on Team A`
          );
        }
        if (usedTeamA.has(uid)) {
          throw new ServiceError(
            400,
            `Player ${uid} is used in more than one matchup for ${event.name}`
          );
        }
        usedTeamA.add(uid);
      }
      for (const uid of m.teamBPlayerIds) {
        if (!teamBMembers.has(uid)) {
          throw new ServiceError(
            400,
            `Matchup ${m.matchupNumber}: player ${uid} is not on Team B`
          );
        }
        if (usedTeamB.has(uid)) {
          throw new ServiceError(
            400,
            `Player ${uid} is used in more than one matchup for ${event.name}`
          );
        }
        usedTeamB.add(uid);
      }

      return {
        matchupNumber: m.matchupNumber,
        format: m.format,
        teamAId: teamA.id,
        teamBId: teamB.id,
        teamAPlayerIds: m.teamAPlayerIds,
        teamBPlayerIds: m.teamBPlayerIds,
      };
    });

    MatchupQueries.replaceForEvent(tournamentId, eventId, upsertInputs);
    return MatchupQueries.listByEventWithPlayers(eventId, teamA.id);
  }
}

export const teamService = new TeamService();
