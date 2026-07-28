import { EventQueries, ScoreQueries, TournamentQueries } from '@/db/queries';
import {
  Event,
  EventType,
  Leaderboard,
  LeaderboardEntry,
  LeaderboardEventBreakdown,
} from '@/types';
import type { TournamentAggregateRow } from '@/db/queries/scoreQueries';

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
