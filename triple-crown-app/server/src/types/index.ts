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
  /** Optional per-hole distance. Length matches `holePars.length` when set. Individual entries may be `null` when not specified. */
  holeYardages?: (number | null)[];
  /** Optional 1..N difficulty ranking. Length matches `holePars.length` when set. Individual entries may be `null`. */
  holeStrokeIndex?: (number | null)[];
  /** Optional freeform per-hole notes ("dogleg left", "water hazard"). */
  holeDescriptions?: string[];
  /** Optional per-hole photo URLs. */
  holePhotoUrls?: string[];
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

export type MatchupFormat = '2v2-best-ball' | '1v1';
export type MatchupStatus = 'not-started' | 'in-progress' | 'final';
export type MatchupLeader = 'A' | 'B' | 'tied';

export interface TournamentRosterEntry {
  tournamentId: string;
  userId: string;
  createdAt: Date;
}

export interface Team {
  id: string;
  tournamentId: string;
  name: string;
  /** Hex color, e.g. "#1976d2". */
  color: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TeamWithMembers extends Team {
  memberIds: string[];
}

export interface TeamMember {
  teamId: string;
  userId: string;
  createdAt: Date;
}

export interface Matchup {
  id: string;
  tournamentId: string;
  eventId: string;
  matchupNumber: number;
  format: MatchupFormat;
  createdAt: Date;
  updatedAt: Date;
}

export interface MatchupPlayer {
  matchupId: string;
  teamId: string;
  userId: string;
}

/** One matchup's live state as computed by the leaderboard service. */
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
  /** Points awarded so far for each team. If status='in-progress' these are provisional. */
  pointsA: number;
  pointsB: number;
}

export interface TeamMatchupSide {
  teamId: string;
  players: Array<{ userId: string; userName: string }>;
  /** Combined best-ball (or 1v1) strokes so far. */
  strokes: number;
  /** Number of holes counted toward `strokes` (min across pair for 2v2, or single player for 1v1). */
  holesPlayed: number;
  /** `strokes - parThroughHoles(event.holePars, holesPlayed)`. */
  toPar: number;
}

export interface TeamStandingsSportBreakdown {
  eventId: string;
  eventType: EventType;
  eventName: string;
  matchups: TeamMatchupResult[];
  /** Sum of matchup points so far for each team on this sport (includes provisional). */
  teamAPoints: number;
  teamBPoints: number;
  /** Max points possible for this sport (= number of matchups). */
  maxPoints: number;
}

export interface TeamStandings {
  tournamentId: string;
  timestamp: string;
  teamA: {
    id: string;
    name: string;
    color: string;
    /** Grand total across sports (includes provisional). */
    points: number;
  };
  teamB: {
    id: string;
    name: string;
    color: string;
    points: number;
  };
  sports: TeamStandingsSportBreakdown[];
  /** Max points possible across all sports. */
  maxPoints: number;
}
