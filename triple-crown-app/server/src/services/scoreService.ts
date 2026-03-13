import { ScoreQueries } from '@/db/queries';
import { Score } from '@/types';

export class ScoreService {
  getScoresByTournament(tournamentId: string): Score[] {
    return ScoreQueries.getScoresByTournament(tournamentId);
  }

  getScoresByEvent(eventId: string): Score[] {
    return ScoreQueries.getScoresByEvent(eventId);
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

  deleteScore(id: string): boolean {
    return ScoreQueries.deleteScore(id);
  }
}

export const scoreService = new ScoreService();
