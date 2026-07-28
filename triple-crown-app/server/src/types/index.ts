export type UserRole = 'player' | 'admin' | 'superadmin';
export type TournamentStatus = 'planning' | 'active' | 'completed';
export type EventType = 'disc-golf' | 'golf' | 'putt-putt';
export type EventStatus = 'pending' | 'active' | 'completed';

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface Tournament {
  id: string;
  name: string;
  year: number;
  date: string;
  location: string;
  status: TournamentStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface Event {
  id: string;
  tournamentId: string;
  type: EventType;
  name: string;
  order: number;
  status: EventStatus;
  coursePar: number;
  holePars: number[];
  createdAt: Date;
}

export interface HoleScore {
  id: string;
  scoreId: string;
  holeNumber: number;
  strokes: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Score {
  id: string;
  tournamentId: string;
  eventId: string;
  playerId: string;
  score: number;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  holes?: HoleScore[];
}

export interface JwtPayload {
  id: string;
  email: string;
  role: UserRole;
}

export type LeaderboardEventFilter = 'overall' | EventType;

export interface LeaderboardEventBreakdown {
  eventId: string;
  eventType: EventType;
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

export interface Leaderboard {
  tournamentId: string;
  eventType: LeaderboardEventFilter;
  /** Present only when `eventType` is a specific event (not `overall`). */
  eventId?: string;
  timestamp: string;
  standings: LeaderboardEntry[];
}
