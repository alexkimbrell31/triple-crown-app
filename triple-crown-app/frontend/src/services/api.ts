import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import {
  AuthResponse,
  Event,
  Leaderboard,
  MatchupWithPlayers,
  PlayerOdds,
  Round,
  Score,
  TeamStandings,
  TeamWithMembers,
  Tournament,
  User,
  UserRole,
} from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

interface CustomAxiosConfig extends AxiosRequestConfig {
  _retry?: boolean;
  _isRefreshRequest?: boolean;
}

class ApiClient {
  private client: AxiosInstance;
  private isRefreshing = false;
  private refreshPromise: Promise<void> | null = null;
  private onLogout?: () => void;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      withCredentials: true,
      timeout: 8000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Response interceptor for handling token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config as CustomAxiosConfig;

        // If this is a refresh request that failed, don't try to refresh again
        if (originalRequest._isRefreshRequest) {
          // Refresh token is invalid, need to logout
          this.handleRefreshFailure();
          return Promise.reject(error);
        }

        // If we get a 401 on a regular request, try to refresh
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          // If already refreshing, wait for the refresh to complete
          if (this.isRefreshing && this.refreshPromise) {
            try {
              await this.refreshPromise;
              return this.client(originalRequest);
            } catch {
              return Promise.reject(error);
            }
          }

          // Start refresh process
          this.isRefreshing = true;
          this.refreshPromise = this.refreshToken();

          try {
            await this.refreshPromise;
            return this.client(originalRequest);
          } catch (refreshError) {
            // Refresh failed, logout the user
            return Promise.reject(refreshError);
          } finally {
            this.isRefreshing = false;
            this.refreshPromise = null;
          }
        }

        return Promise.reject(error);
      }
    );
  }

  // Register logout callback for when refresh fails
  setOnLogout(callback: () => void): void {
    this.onLogout = callback;
  }

  private handleRefreshFailure(): void {
    // Call logout callback if registered
    // The callback is responsible for handling redirect logic
    if (this.onLogout) {
      this.onLogout();
    }
  }

  // Auth endpoints
  async signup(email: string, password: string, name: string): Promise<AuthResponse> {
    const response = await this.client.post('/auth/register', {
      email,
      password,
      name,
    });
    return response.data;
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await this.client.post('/auth/login', {
      email,
      password,
    });
    return response.data;
  }

  async logout(): Promise<void> {
    await this.client.post('/auth/logout');
  }

  async refreshToken(): Promise<void> {
    const config: CustomAxiosConfig = {
      _isRefreshRequest: true,
    };
    await this.client.post('/auth/refresh', {}, config);
  }

  // Tournament endpoints
  async getTournaments() {
    const response = await this.client.get('/tournaments');
    return response.data;
  }

  async getActiveTournament(): Promise<{ tournament: Tournament; events: Event[] }> {
    const response = await this.client.get('/tournaments/active');
    return response.data;
  }

  async getTournament(id: string): Promise<{ tournament: Tournament; events: Event[] }> {
    const response = await this.client.get(`/tournaments/${id}`);
    return response.data;
  }

  async createTournament(data: Partial<Tournament>) {
    const response = await this.client.post('/tournaments', data);
    return response.data;
  }

  async updateTournament(id: string, data: Partial<Tournament>) {
    const response = await this.client.put(`/tournaments/${id}`, data);
    return response.data;
  }

  // Event endpoints
  async getEvents(tournamentId: string): Promise<{ events: Event[] }> {
    const response = await this.client.get(`/events/tournament/${tournamentId}`);
    return response.data;
  }

  async updateEventCourse(
    eventId: string,
    data: {
      name: string;
      holePars: number[];
      holeYardages?: (number | null)[];
      holeStrokeIndex?: (number | null)[];
      holeDescriptions?: string[];
      holePhotoUrls?: string[];
    }
  ): Promise<Event> {
    const response = await this.client.patch<{ event: Event }>(
      `/events/${eventId}/course`,
      data
    );
    return response.data.event;
  }

  // Score endpoints
  async upsertScore(data: Pick<Score, 'tournamentId' | 'eventId' | 'playerId' | 'score'>) {
    const response = await this.client.put('/scores', data);
    return response.data;
  }

  async getScoresByTournament(tournamentId: string): Promise<{ scores: Score[] }> {
    const response = await this.client.get(`/scores/tournament/${tournamentId}`);
    return response.data;
  }

  async getScoresByEvent(eventId: string): Promise<{ scores: Score[] }> {
    const response = await this.client.get(`/scores/event/${eventId}`);
    return response.data;
  }

  async deleteScore(scoreId: string) {
    const response = await this.client.delete(`/scores/${scoreId}`);
    return response.data;
  }

  // Hole-score endpoints
  async getRound(params: {
    tournamentId: string;
    eventId: string;
    playerId: string;
  }): Promise<Round> {
    const response = await this.client.get('/scores/round', { params });
    return response.data;
  }

  async upsertHoleScore(data: {
    tournamentId: string;
    eventId: string;
    playerId: string;
    holeNumber: number;
    strokes: number;
  }): Promise<Round> {
    const response = await this.client.put('/scores/hole', data);
    return response.data;
  }

  async deleteHoleScore(data: {
    tournamentId: string;
    eventId: string;
    playerId: string;
    holeNumber: number;
  }): Promise<Round> {
    const response = await this.client.delete('/scores/hole', { data });
    return response.data;
  }

  // Leaderboard endpoints
  async getLeaderboard(
    tournamentId: string,
    event?: 'disc-golf' | 'golf' | 'putt-putt'
  ): Promise<Leaderboard> {
    const response = await this.client.get<Leaderboard>(
      `/tournaments/${tournamentId}/leaderboard`,
      { params: event ? { event } : undefined }
    );
    return response.data;
  }

  async getTeamStandings(tournamentId: string): Promise<TeamStandings | null> {
    const response = await this.client.get<{ standings: TeamStandings | null }>(
      `/tournaments/${tournamentId}/team-standings`
    );
    return response.data.standings;
  }

  // Roster + team + matchup endpoints (superadmin writes)
  async getRoster(tournamentId: string): Promise<string[]> {
    const response = await this.client.get<{ userIds: string[] }>(
      `/tournaments/${tournamentId}/roster`
    );
    return response.data.userIds;
  }

  async setRoster(tournamentId: string, userIds: string[]): Promise<string[]> {
    const response = await this.client.put<{ userIds: string[] }>(
      `/tournaments/${tournamentId}/roster`,
      { userIds }
    );
    return response.data.userIds;
  }

  async getTeams(tournamentId: string): Promise<TeamWithMembers[]> {
    const response = await this.client.get<{ teams: TeamWithMembers[] }>(
      `/tournaments/${tournamentId}/teams`
    );
    return response.data.teams;
  }

  async setTeams(
    tournamentId: string,
    teams: Array<{ id?: string; name: string; color: string; memberIds: string[] }>
  ): Promise<TeamWithMembers[]> {
    const response = await this.client.put<{ teams: TeamWithMembers[] }>(
      `/tournaments/${tournamentId}/teams`,
      { teams }
    );
    return response.data.teams;
  }

  async getMatchups(tournamentId: string, eventId: string): Promise<MatchupWithPlayers[]> {
    const response = await this.client.get<{ matchups: MatchupWithPlayers[] }>(
      `/tournaments/${tournamentId}/events/${eventId}/matchups`
    );
    return response.data.matchups;
  }

  async setMatchups(
    tournamentId: string,
    eventId: string,
    matchups: Array<{
      matchupNumber: number;
      format: '2v2-best-ball' | '1v1';
      teamAPlayerIds: string[];
      teamBPlayerIds: string[];
    }>
  ): Promise<MatchupWithPlayers[]> {
    const response = await this.client.put<{ matchups: MatchupWithPlayers[] }>(
      `/tournaments/${tournamentId}/events/${eventId}/matchups`,
      { matchups }
    );
    return response.data.matchups;
  }

  // Analytics endpoints
  async getOdds(tournamentId: string): Promise<PlayerOdds[]> {
    const response = await this.client.get(`/analytics/odds/${tournamentId}`);
    return response.data;
  }

  async getPlayerStats(userId: string) {
    const response = await this.client.get(`/analytics/player/${userId}/history`);
    return response.data;
  }

  async getTournamentStats(tournamentId: string) {
    const response = await this.client.get(`/analytics/tournament/${tournamentId}/stats`);
    return response.data;
  }

  // User endpoints
  async getCurrentUser() {
    const response = await this.client.get('/auth/me');
    return response.data.user;
  }

  async updateMe(data: {
    name?: string;
    currentPassword?: string;
    newPassword?: string;
  }): Promise<User> {
    const response = await this.client.patch<{ user: User }>('/auth/me', data);
    return response.data.user;
  }

  async getUser(userId: string) {
    const response = await this.client.get(`/users/${userId}`);
    return response.data;
  }

  async getUsers() {
    const response = await this.client.get('/users');
    return response.data;
  }

  async listUsers(): Promise<User[]> {
    const response = await this.client.get<{ users: User[] }>('/users');
    return response.data.users;
  }

  async updateUser(userId: string, data: any) {
    // Server route is PATCH /users/:id (see server/src/routes/userRoutes.ts)
    const response = await this.client.patch(`/users/${userId}`, data);
    return response.data;
  }

  async resetUserPassword(userId: string, newPassword: string): Promise<User> {
    const response = await this.client.post<{ user: User }>(
      `/users/${userId}/reset-password`,
      { newPassword }
    );
    return response.data.user;
  }

  async updateUserRole(userId: string, role: UserRole): Promise<User> {
    const response = await this.client.patch<{ user: User }>(
      `/users/${userId}/role`,
      { role }
    );
    return response.data.user;
  }
}

export default new ApiClient();
