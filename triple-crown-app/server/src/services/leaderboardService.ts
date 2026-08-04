import { EventQueries, ScoreQueries, TournamentQueries, TeamQueries, MatchupQueries, UserQueries } from '@/db/queries';
import {
  Event,
  EventType,
  Leaderboard,
  LeaderboardEntry,
  LeaderboardEventBreakdown,
  MatchupFormat,
  TeamMatchupResult,
  TeamMatchupSide,
  TeamStandings,
  TeamStandingsSportBreakdown,
} from '@/types';
import type { TournamentAggregateRow, TournamentHoleRow } from '@/db/queries/scoreQueries';
import type { MatchupPlayerRow } from '@/db/queries/matchupQueries';

interface AggregatedPlayer {
  playerId: string;
  playerName: string;
  totalScore: number;
  totalHolesPlayed: number;
  byEventId: Map<string, LeaderboardEventBreakdown>;
}

export class LeaderboardService {
  /** Returns `undefined` if the tournament does not exist. */
  tournamentExists(tournamentId: string): boolean {
    return TournamentQueries.getTournamentById(tournamentId) !== undefined;
  }

  /** Returns the event on the tournament matching `eventType`, or `undefined` if not found. */
  resolveEvent(tournamentId: string, eventType: EventType): Event | undefined {
    const events = EventQueries.getEventsByTournament(tournamentId);
    return events.find(event => event.type === eventType);
  }

  getEventLeaderboard(tournamentId: string, event: Event): Leaderboard {
    const rows = ScoreQueries.getEventLeaderboardRows(tournamentId, event.id);

    const entries = rows.map<Omit<LeaderboardEntry, 'rank'>>(row => ({
      playerId: row.playerId,
      playerName: row.playerName,
      score: row.score,
      holesPlayed: row.holesPlayed,
      toPar: row.score - parThroughHoles(event.holePars, row.holesPlayed),
    }));

    return {
      tournamentId,
      eventType: event.type,
      eventId: event.id,
      timestamp: new Date().toISOString(),
      standings: rankStandings(entries),
    };
  }

  getOverallLeaderboard(tournamentId: string): Leaderboard {
    const events = EventQueries.getEventsByTournament(tournamentId);
    const rows = ScoreQueries.getTournamentAggregateRows(tournamentId);
    const players = groupByPlayer(rows);

    const entries = Array.from(players.values()).map<Omit<LeaderboardEntry, 'rank'>>(player => {
      // Build eventScores[] in Event.order, with blanks (score 0, holesPlayed 0, toPar 0)
      // for events the player has not started so column alignment is stable across rows.
      const eventScores = events.map<LeaderboardEventBreakdown>(evt => {
        const breakdown = player.byEventId.get(evt.id);
        return (
          breakdown ?? {
            eventId: evt.id,
            eventType: evt.type,
            score: 0,
            holesPlayed: 0,
            toPar: 0,
          }
        );
      });

      const totalToPar = eventScores.reduce((acc, ev) => acc + ev.toPar, 0);

      return {
        playerId: player.playerId,
        playerName: player.playerName,
        score: player.totalScore,
        holesPlayed: player.totalHolesPlayed,
        toPar: totalToPar,
        eventScores,
      };
    });

    return {
      tournamentId,
      eventType: 'overall',
      timestamp: new Date().toISOString(),
      standings: rankStandings(entries),
    };
  }

  /**
   * Live team standings for the 6v6 competition. Returns `null` if the tournament has no
   * teams or no matchups configured yet — the frontend uses this to hide the section.
   */
  getTeamStandings(tournamentId: string): TeamStandings | null {
    if (!TournamentQueries.getTournamentById(tournamentId)) return null;

    const teams = TeamQueries.listByTournament(tournamentId);
    if (teams.length !== 2) return null;
    const [teamA, teamB] = teams;

    const matchupPlayers = MatchupQueries.listAllPlayersForTournament(tournamentId);
    if (matchupPlayers.length === 0) return null;

    const events = EventQueries.getEventsByTournament(tournamentId);
    const eventById = new Map(events.map(e => [e.id, e]));

    const holeRows = ScoreQueries.getTournamentHoleRows(tournamentId);
    // Index holes as (playerId + '|' + eventId + '|' + holeNumber) -> strokes.
    const holeIndex = new Map<string, number>();
    for (const row of holeRows) {
      holeIndex.set(`${row.playerId}|${row.eventId}|${row.holeNumber}`, row.strokes);
    }

    // Cache user names in one lookup.
    const userIds = Array.from(new Set(matchupPlayers.map(mp => mp.userId)));
    const userNameById = new Map<string, string>();
    for (const uid of userIds) {
      const user = UserQueries.getUserById(uid);
      if (user) userNameById.set(user.id, user.name);
    }

    // Group matchup_players by (matchupId, teamId).
    const groups = groupMatchupPlayers(matchupPlayers);

    // Build per-sport breakdowns preserving event order.
    const sports: TeamStandingsSportBreakdown[] = events
      .slice()
      .sort((a, b) => a.order - b.order)
      .flatMap(event => {
        const matchupsForEvent = Array.from(groups.values()).filter(
          g => g.eventId === event.id
        );
        if (matchupsForEvent.length === 0) return [] as TeamStandingsSportBreakdown[];

        const matchupResults: TeamMatchupResult[] = matchupsForEvent
          .sort((a, b) => a.matchupNumber - b.matchupNumber)
          .map(mg =>
            computeMatchupResult({
              matchupId: mg.matchupId,
              matchupNumber: mg.matchupNumber,
              format: mg.format,
              event,
              teamAId: teamA.id,
              teamBId: teamB.id,
              playersByTeam: mg.playersByTeam,
              holeIndex,
              userNameById,
            })
          );

        const teamAPoints = matchupResults.reduce((acc, m) => acc + m.pointsA, 0);
        const teamBPoints = matchupResults.reduce((acc, m) => acc + m.pointsB, 0);

        return [
          {
            eventId: event.id,
            eventType: event.type,
            eventName: event.name,
            matchups: matchupResults,
            teamAPoints,
            teamBPoints,
            maxPoints: matchupResults.length,
          },
        ];
      });

    const teamAPointsTotal = sports.reduce((acc, s) => acc + s.teamAPoints, 0);
    const teamBPointsTotal = sports.reduce((acc, s) => acc + s.teamBPoints, 0);
    const maxPoints = sports.reduce((acc, s) => acc + s.maxPoints, 0);

    return {
      tournamentId,
      timestamp: new Date().toISOString(),
      teamA: { id: teamA.id, name: teamA.name, color: teamA.color, points: teamAPointsTotal },
      teamB: { id: teamB.id, name: teamB.name, color: teamB.color, points: teamBPointsTotal },
      sports,
      maxPoints,
    };
  }
}

/**
 * Sum of `holePars[0..holesPlayed-1]`. If holePars is shorter than `holesPlayed`
 * (bad seed data), we sum what we have and stop — better than throwing.
 */
function parThroughHoles(holePars: number[], holesPlayed: number): number {
  if (holesPlayed <= 0 || holePars.length === 0) return 0;
  const upto = Math.min(holesPlayed, holePars.length);
  let sum = 0;
  for (let i = 0; i < upto; i++) sum += holePars[i];
  return sum;
}

function parseHolePars(raw: string | null | undefined): number[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every(v => typeof v === 'number')) {
      return parsed;
    }
  } catch {
    // fall through
  }
  return [];
}

function groupByPlayer(rows: TournamentAggregateRow[]): Map<string, AggregatedPlayer> {
  const players = new Map<string, AggregatedPlayer>();

  for (const row of rows) {
    let player = players.get(row.playerId);
    if (!player) {
      player = {
        playerId: row.playerId,
        playerName: row.playerName,
        totalScore: 0,
        totalHolesPlayed: 0,
        byEventId: new Map(),
      };
      players.set(row.playerId, player);
    }

    const holePars = parseHolePars(row.holeParsJson);
    const toPar = row.score - parThroughHoles(holePars, row.holesPlayed);

    player.totalScore += row.score;
    player.totalHolesPlayed += row.holesPlayed;
    player.byEventId.set(row.eventId, {
      eventId: row.eventId,
      eventType: row.eventType,
      score: row.score,
      holesPlayed: row.holesPlayed,
      toPar,
    });
  }

  return players;
}

/**
 * Sorts ascending by `score`, tie-breaks by more `holesPlayed`, and assigns dense ranks
 * (ties share a rank; the next distinct group is rank + 1).
 */
function rankStandings(entries: Array<Omit<LeaderboardEntry, 'rank'>>): LeaderboardEntry[] {
  const sorted = [...entries].sort((a, b) => {
    if (a.score !== b.score) return a.score - b.score;
    if (a.holesPlayed !== b.holesPlayed) return b.holesPlayed - a.holesPlayed;
    return a.playerName.localeCompare(b.playerName);
  });

  const ranked: LeaderboardEntry[] = [];
  let currentRank = 0;
  let prevScore: number | null = null;
  let prevHoles: number | null = null;

  for (const entry of sorted) {
    const tiesWithPrev = entry.score === prevScore && entry.holesPlayed === prevHoles;
    if (!tiesWithPrev) currentRank += 1;
    ranked.push({ rank: currentRank, ...entry });
    prevScore = entry.score;
    prevHoles = entry.holesPlayed;
  }

  return ranked;
}

export const leaderboardService = new LeaderboardService();

interface MatchupGroup {
  matchupId: string;
  eventId: string;
  matchupNumber: number;
  format: MatchupFormat;
  playersByTeam: Map<string, string[]>;
}

function groupMatchupPlayers(rows: MatchupPlayerRow[]): Map<string, MatchupGroup> {
  const groups = new Map<string, MatchupGroup>();
  for (const row of rows) {
    let group = groups.get(row.matchupId);
    if (!group) {
      group = {
        matchupId: row.matchupId,
        eventId: row.eventId,
        matchupNumber: row.matchupNumber,
        format: row.format,
        playersByTeam: new Map(),
      };
      groups.set(row.matchupId, group);
    }
    const list = group.playersByTeam.get(row.teamId) ?? [];
    list.push(row.userId);
    group.playersByTeam.set(row.teamId, list);
  }
  return groups;
}

interface ComputeMatchupInput {
  matchupId: string;
  matchupNumber: number;
  format: MatchupFormat;
  event: Event;
  teamAId: string;
  teamBId: string;
  playersByTeam: Map<string, string[]>;
  holeIndex: Map<string, number>;
  userNameById: Map<string, string>;
}

function computeMatchupResult(input: ComputeMatchupInput): TeamMatchupResult {
  const {
    matchupId,
    matchupNumber,
    format,
    event,
    teamAId,
    teamBId,
    playersByTeam,
    holeIndex,
    userNameById,
  } = input;

  const teamAPlayerIds = playersByTeam.get(teamAId) ?? [];
  const teamBPlayerIds = playersByTeam.get(teamBId) ?? [];

  const teamA = computeSide(teamAId, teamAPlayerIds, event, holeIndex, userNameById);
  const teamB = computeSide(teamBId, teamBPlayerIds, event, holeIndex, userNameById);

  const totalHoles = event.holePars.length || 18;
  const allPlayerIds = [...teamAPlayerIds, ...teamBPlayerIds];
  const everyPlayerFinished = allPlayerIds.every(uid =>
    playerHolesPlayed(uid, event.id, holeIndex, totalHoles) === totalHoles
  );
  const anyPlayerStarted = allPlayerIds.some(uid =>
    playerHolesPlayed(uid, event.id, holeIndex, totalHoles) > 0
  );

  let status: TeamMatchupResult['status'];
  if (!anyPlayerStarted) status = 'not-started';
  else if (everyPlayerFinished) status = 'final';
  else status = 'in-progress';

  const leader = decideLeader(teamA.strokes, teamB.strokes, status);

  let pointsA = 0;
  let pointsB = 0;
  if (status !== 'not-started') {
    if (leader === 'A') pointsA = 1;
    else if (leader === 'B') pointsB = 1;
    else if (leader === 'tied') {
      pointsA = 0.5;
      pointsB = 0.5;
    }
  }

  return {
    matchupId,
    eventId: event.id,
    eventType: event.type,
    matchupNumber,
    format,
    teamA,
    teamB,
    status,
    leader: status === 'not-started' ? 'not-started' : (leader as 'A' | 'B' | 'tied'),
    pointsA,
    pointsB,
  };
}

/**
 * Best-ball for a pair (or single-player for 1v1) across the event's holes.
 * For each hole where at least one player has a score, use the min strokes.
 * If only one partner has a score on that hole, use that single score.
 */
function computeSide(
  teamId: string,
  playerIds: string[],
  event: Event,
  holeIndex: Map<string, number>,
  userNameById: Map<string, string>
): TeamMatchupSide {
  const totalHoles = event.holePars.length || 18;
  let strokes = 0;
  let holesPlayed = 0;
  for (let hole = 1; hole <= totalHoles; hole++) {
    let best: number | null = null;
    for (const uid of playerIds) {
      const s = holeIndex.get(`${uid}|${event.id}|${hole}`);
      if (typeof s === 'number' && (best === null || s < best)) {
        best = s;
      }
    }
    if (best !== null) {
      strokes += best;
      holesPlayed += 1;
    }
  }

  return {
    teamId,
    players: playerIds.map(uid => ({
      userId: uid,
      userName: userNameById.get(uid) ?? uid,
    })),
    strokes,
    holesPlayed,
    toPar: strokes - parThroughHoles(event.holePars, holesPlayed),
  };
}

function playerHolesPlayed(
  userId: string,
  eventId: string,
  holeIndex: Map<string, number>,
  totalHoles: number
): number {
  let count = 0;
  for (let hole = 1; hole <= totalHoles; hole++) {
    if (holeIndex.has(`${userId}|${eventId}|${hole}`)) count += 1;
  }
  return count;
}

function decideLeader(
  strokesA: number,
  strokesB: number,
  status: TeamMatchupResult['status']
): 'A' | 'B' | 'tied' | 'not-started' {
  if (status === 'not-started') return 'not-started';
  if (strokesA < strokesB) return 'A';
  if (strokesB < strokesA) return 'B';
  return 'tied';
}
