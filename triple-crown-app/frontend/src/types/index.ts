export type UserRole = 'player' | 'admin';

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
  eventType: 'overall' | 'disc-golf' | 'golf' | 'putt-putt';
  timestamp: string;
  standings: LeaderboardEntry[];
}

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  playerName: string;
  score: number;
  eventScores?: number[];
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
