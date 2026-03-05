import axios, { AxiosInstance } from 'axios';
import { AuthResponse, Leaderboard, PlayerOdds, Score, Tournament } from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      withCredentials: true,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Response interceptor for handling token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;
          try {
            await this.refreshToken();
            return this.client(originalRequest);
          } catch {
            // Redirect to login
            if (typeof window !== 'undefined') {
              window.location.href = '/login';
            }
          }
        }

        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async signup(email: string, password: string, name: string): Promise<AuthResponse> {
    const response = await this.client.post('/auth/signup', {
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
    await this.client.post('/auth/refresh');
  }

  // Tournament endpoints
  async getTournaments() {
    const response = await this.client.get('/tournaments');
    return response.data;
  }

  async getTournament(id: string): Promise<Tournament> {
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

  // Score endpoints
  async submitScore(data: Omit<Score, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>) {
    const response = await this.client.post('/scores', data);
    return response.data;
  }

  async getScores(tournamentId: string) {
    const response = await this.client.get(`/tournaments/${tournamentId}/scores`);
    return response.data;
  }

  async deleteScore(scoreId: string) {
    const response = await this.client.delete(`/scores/${scoreId}`);
    return response.data;
  }

  // Leaderboard endpoints
  async getLeaderboard(tournamentId: string, eventType?: string): Promise<Leaderboard> {
    let url = `/tournaments/${tournamentId}/leaderboard`;
    if (eventType) {
      url += `?event=${eventType}`;
    }
    const response = await this.client.get(url);
    return response.data;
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
    const response = await this.client.get('/users/me');
    return response.data;
  }

  async getUser(userId: string) {
    const response = await this.client.get(`/users/${userId}`);
    return response.data;
  }

  async getUsers() {
    const response = await this.client.get('/users');
    return response.data;
  }

  async updateUser(userId: string, data: any) {
    const response = await this.client.put(`/users/${userId}`, data);
    return response.data;
  }
}

export default new ApiClient();
