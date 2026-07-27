import { HoleScoreQueries, ScoreQueries } from '@/db/queries';
import { HoleScore, Score } from '@/types';

export interface Round {
  score: Score | null;
  holes: HoleScore[];
}

export class ScoreService {
  getScoresByTournament(tournamentId: string): Score[] {
    return ScoreQueries.getScoresByTournament(tournamentId);
  }

  getScoresByEvent(eventId: string): Score[] {
    return ScoreQueries.getScoresByEvent(eventId);
  }

  getRound(tournamentId: string, eventId: string, playerId: string): Round {
    const score = ScoreQueries.findByPlayerEvent(tournamentId, eventId, playerId) ?? null;
    const holes = score ? HoleScoreQueries.getByScoreId(score.id) : [];
    return { score, holes };
  }

  upsertScore(
    tournamentId: string,
    eventId: string,
    playerId: string,
    score: number,
    createdBy: string
  ): Score {
    return ScoreQueries.upsertScore(tournamentId, eventId, playerId, score, createdBy);
  }

  /**
   * Upserts a single hole for a player's round, recomputing the parent score total.
   * Creates the parent scores row on demand if this is the first hole entered.
   */
  upsertHole(
    tournamentId: string,
    eventId: string,
    playerId: string,
    holeNumber: number,
    strokes: number,
    createdBy: string
  ): Round {
    const parent = ScoreQueries.ensureScoreRow(tournamentId, eventId, playerId, createdBy);
    HoleScoreQueries.upsertHole(parent.id, holeNumber, strokes);
    ScoreQueries.recomputeTotal(parent.id);

    const score = ScoreQueries.getScoreById(parent.id) ?? null;
    const holes = HoleScoreQueries.getByScoreId(parent.id);
    return { score, holes };
  }

  deleteHole(
    tournamentId: string,
    eventId: string,
    playerId: string,
    holeNumber: number
  ): Round {
    const existing = ScoreQueries.findByPlayerEvent(tournamentId, eventId, playerId);
    if (!existing) return { score: null, holes: [] };

    HoleScoreQueries.deleteHole(existing.id, holeNumber);
    ScoreQueries.recomputeTotal(existing.id);

    const score = ScoreQueries.getScoreById(existing.id) ?? null;
    const holes = HoleScoreQueries.getByScoreId(existing.id);
    return { score, holes };
  }

  deleteScore(id: string): boolean {
    return ScoreQueries.deleteScore(id);
  }
}

export const scoreService = new ScoreService();
