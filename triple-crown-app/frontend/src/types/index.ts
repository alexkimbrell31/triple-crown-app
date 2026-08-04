export type UserRole = 'player' | 'admin' | 'superadmin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface Tournament {
  id: string;
  name: string;
  year: number;
  date: string;
  location: string;
  status: 'planning' | 'active' | 'completed';
  createdAt: string;
  updatedAt: string;
}

export interface Event {
  id: string;
  tournamentId: string;
  type: 'disc-golf' | 'golf' | 'putt-putt';
  name: string;
  order: number;
  status: 'pending' | 'active' | 'completed';
  coursePar: number;
  holePars: number[];
  /** Optional per-hole distance. Length matches `holePars.length` when set. Entries may be `null`. */
  holeYardages?: (number | null)[];
  /** Optional 1..N difficulty ranking per hole. Length matches `holePars.length` when set. Entries may be `null`. */
  holeStrokeIndex?: (number | null)[];
  /** Optional freeform per-hole notes. Length matches `holePars.length` when set. */
  holeDescriptions?: string[];
  /** Optional per-hole photo URLs. Length matches `holePars.length` when set. */
  holePhotoUrls?: string[];
  createdAt: string;
}

export interface HoleScore {
  id: string;
  scoreId: string;
  holeNumber: number;
  strokes: number;
  createdAt: string;
  updatedAt: string;
}

export interface Score {
  id: string;
  tournamentId: string;
  eventId: string;
  playerId: string;
  score: number;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  holes?: HoleScore[];
}

export interface Round {
  score: Score | null;
  holes: HoleScore[];
}

export interface PlayerRoundState {
  playerId: string;
  playerName: string;
  scores: (number | null)[];
}

export interface Leaderboard {
  tournamentId: string;
  eventType: 'overall' | 'disc-golf' | 'golf' | 'putt-putt';
  /** Present only when `eventType` is a specific event (not `overall`). */
  eventId?: string;
  timestamp: string;
  standings: LeaderboardEntry[];
}

export interface LeaderboardEventBreakdown {
  eventId: string;
  eventType: 'disc-golf' | 'golf' | 'putt-putt';
  score: number;
  holesPlayed: number;
  toPar: number;
}

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  playerName: string;
  score: number;
  toPar: number;
  holesPlayed: number;
  /** Present only on the overall leaderboard: one entry per tournament event in `Event.order`. */
  eventScores?: LeaderboardEventBreakdown[];
}

export interface PlayerOdds {
  playerId: string;
  playerName: string;
  currentScore: number;
  winProbability: number;
  placementOdds: {
    first: number;
    second: number;
    third: number;
  };
}

export interface AuthResponse {
  user: User;
}

export type MatchupFormat = '2v2-best-ball' | '1v1';
export type MatchupStatus = 'not-started' | 'in-progress' | 'final';
export type MatchupLeader = 'A' | 'B' | 'tied';
export type EventType = 'disc-golf' | 'golf' | 'putt-putt';

export interface Team {
  id: string;
  tournamentId: string;
  name: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamWithMembers extends Team {
  memberIds: string[];
}

export interface Matchup {
  id: string;
  tournamentId: string;
  eventId: string;
  matchupNumber: number;
  format: MatchupFormat;
  createdAt: string;
  updatedAt: string;
}

export interface MatchupWithPlayers extends Matchup {
  /** Player IDs on Team A (2 for 2v2, 1 for 1v1). */
  teamAPlayerIds: string[];
  /** Player IDs on Team B (2 for 2v2, 1 for 1v1). */
  teamBPlayerIds: string[];
}

export interface TeamMatchupSide {
  teamId: string;
  players: Array<{ userId: string; userName: string }>;
  strokes: number;
  holesPlayed: number;
  toPar: number;
}

export interface TeamMatchupResult {
  matchupId: string;
  eventId: string;
  eventType: EventType;
  matchupNumber: number;
  format: MatchupFormat;
  teamA: TeamMatchupSide;
  teamB: TeamMatchupSide;
  status: MatchupStatus;
  leader: MatchupLeader | 'not-started';
  pointsA: number;
  pointsB: number;
}

export interface TeamStandingsSportBreakdown {
  eventId: string;
  eventType: EventType;
  eventName: string;
  matchups: TeamMatchupResult[];
  teamAPoints: number;
  teamBPoints: number;
  maxPoints: number;
}

export interface TeamStandings {
  tournamentId: string;
  timestamp: string;
  teamA: { id: string; name: string; color: string; points: number };
  teamB: { id: string; name: string; color: string; points: number };
  sports: TeamStandingsSportBreakdown[];
  maxPoints: number;
}
