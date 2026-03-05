# Triple Crown App - Technical Approaches & Implementation Details

## Real-Time Scoring Updates

### Current Approach: Polling
**Why**: Simple, reliable, sufficient for 10-15 users with infrequent updates

**Implementation**:
- Frontend polls `/api/tournaments/:tourId/leaderboard` every 30-60 seconds
- Custom React hook `usePolling()` manages polling logic
- Graceful cleanup on component unmount
- Exponential backoff on API failures

**Leaderboard Endpoint**:
```typescript
GET /api/tournaments/:tourId/leaderboard
Response:
{
  "eventType": "overall|disc-golf|golf|putt-putt",
  "timestamp": "ISO8601",
  "standings": [
    {
      "rank": 1,
      "playerId": "uuid",
      "playerName": "John Doe",
      "score": 210,
      "eventScores": [70, 72, 68]
    }
  ]
}
```

**Polling Hook**:
```typescript
// frontend/src/hooks/usePolling.ts
export const usePolling = (url: string, interval: number = 30000) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const response = await api.get(url);
        setData(response.data);
      } catch (err) {
        setError(err);
      }
    }, interval);
    
    return () => clearInterval(timer);
  }, [url, interval]);
  
  return { data, error };
};
```

### Future: WebSockets Option
- **If needed**: Upgrade to Socket.IO for real-time updates
- **Benefits**: Instant updates, reduced latency
- **Cost**: Increased complexity, server resources
- **Trigger**: Only if user experience suffers with polling

## Odds Calculation Strategy

### Phase 1: Simple Percentage Model

#### Per-Event Odds (Single Event Active)
When disc golf is currently in progress:
```
Players Remaining Strokes = (Course Par * Number of Holes) - Current Score

Win Probability = (Remaining Strokes for Player) / (Total of All Players' Remaining Strokes)

Example:
- Course Par: 54 (18 holes × 3)
- Player A: Currently 28 strokes (26 remaining)
- Player B: Currently 30 strokes (24 remaining)
- Player C: Currently 25 strokes (29 remaining)

Total Remaining: 26 + 24 + 29 = 79
Player A Win%: 26/79 = 32.9%
Player B Win%: 24/79 = 30.4%
Player C Win%: 29/79 = 36.7%
```

#### Overall Tournament Odds (After Events Complete)
When some events are done, others remain:
```
Remaining Strokes Deficit = (Tournament Average Score × Remaining Events) - Current Total

For each player:
1. Calculate expected final score (current + average remaining)
2. Rank players by expected score
3. Calculate probability based on relative position
```

### Phase 2: Advanced Statistical Model (Future)

#### Factors to Consider
1. **Historical Performance**
   - Player's average score per event
   - Standard deviation of scores
   - Performance variance

2. **Current Performance**
   - Trend during current tournament
   - Score vs personal average
   - Momentum (improving/declining)

3. **Event-Specific Performance**
   - Each player's strength per event type
   - Head-to-head record vs opponents

#### Bayesian Approach
```
P(Player Wins | Current Scores) ∝ 
  P(Current Scores | Player Wins) × P(Player Wins | Historical Data)

Use historical tournament data to establish prior probabilities,
then update based on current tournament performance.
```

### Odds Calculation Service

```typescript
// server/src/services/oddsCalculationService.ts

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

export class OddsCalculationService {
  
  // Calculate odds for active event
  calculateEventOdds(
    eventScores: Score[],
    eventDetails: Event
  ): PlayerOdds[] {
    const players = this.groupByPlayer(eventScores);
    const totalRemaining = this.calculateTotalRemaining(players, eventDetails);
    
    return players.map(player => ({
      playerId: player.id,
      playerName: player.name,
      currentScore: player.score,
      winProbability: player.remaining / totalRemaining,
      placementOdds: this.calculatePlacementOdds(player, players)
    }));
  }
  
  // Calculate overall tournament odds
  calculateTournamentOdds(
    tournament: Tournament,
    allScores: Score[]
  ): PlayerOdds[] {
    const players = this.aggregateScores(allScores);
    const completedEvents = this.getCompletedEvents(tournament);
    const remainingEvents = this.getRemainingEvents(tournament);
    
    return players.map(player => {
      const projectedFinalScore = this.projectFinalScore(
        player,
        remainingEvents
      );
      return {
        playerId: player.id,
        playerName: player.name,
        currentScore: player.totalScore,
        winProbability: this.calculateWinProbability(player, players),
        placementOdds: this.calculatePlacementOdds(player, players)
      };
    });
  }
  
  private calculateTotalRemaining(players: Player[], event: Event): number {
    return players.reduce((sum, p) => sum + p.remaining, 0);
  }
  
  private projectFinalScore(player: Player, remainingEvents: Event[]): number {
    const avgPerEvent = player.totalScore / player.completedEvents;
    const projectedRemaining = avgPerEvent * remainingEvents.length;
    return player.totalScore + projectedRemaining;
  }
}
```

### Odds Display Strategy

**Player View**:
- Show current win probability percentage
- Show placement odds (top 3)
- Update every 30-60 seconds with leaderboard
- Visual indicator of trend (up/down)

**Admin Dashboard**:
- Detailed odds breakdown
- Recalculate button (manual)
- Historical odds tracking
- Export odds history

## Score Management Architecture

### Score Submission Flow

```typescript
// frontend/src/components/scoring/ScoreInput.tsx

const ScoreInput = ({ tournamentId, eventId, playerId }) => {
  const [score, setScore] = useState('');
  const [loading, setLoading] = useState(false);
  
  const handleSubmit = async () => {
    setLoading(true);
    try {
      const response = await api.post('/api/scores', {
        tournamentId,
        eventId,
        playerId,
        score: parseInt(score),
        timestamp: new Date().toISOString()
      });
      
      // Update local state / trigger refresh
      onScoreSubmitted(response.data);
    } finally {
      setLoading(false);
    }
  };
};
```

### Backend Score Processing

```typescript
// server/src/controllers/scoreController.ts

export class ScoreController {
  
  async submitScore(req: Request, res: Response) {
    const { tournamentId, eventId, playerId, score } = req.body;
    
    // Validate
    if (!this.isValidScore(score)) {
      throw new ValidationError('Invalid score');
    }
    
    // Check authorization (player can only edit own, admin can edit any)
    await this.checkAuthorization(req.user, playerId);
    
    // Check for existing score (update or create)
    const existing = await Score.findOne({
      tournamentId, eventId, playerId
    });
    
    let savedScore;
    if (existing) {
      // Update existing score
      existing.score = score;
      existing.updatedAt = new Date();
      existing.updatedBy = req.user.id;
      savedScore = await existing.save();
    } else {
      // Create new score
      savedScore = await Score.create({
        tournamentId, eventId, playerId, score,
        createdBy: req.user.id
      });
    }
    
    // Trigger leaderboard recalculation
    await this.invalidateLeaderboardCache(tournamentId);
    
    // Return updated standings
    const standings = await this.getLeaderboard(tournamentId);
    res.json({ score: savedScore, standings });
  }
  
  async deleteScore(req: Request, res: Response) {
    const { scoreId } = req.params;
    
    // Only admins can delete
    if (req.user.role !== 'admin') {
      throw new UnauthorizedError();
    }
    
    const score = await Score.findById(scoreId);
    await score.remove();
    
    // Recalculate leaderboard
    await this.invalidateLeaderboardCache(score.tournamentId);
    
    res.json({ success: true });
  }
}
```

### Score Validation Rules

```typescript
// server/src/services/scoreService.ts

export class ScoreValidationService {
  
  validateScore(score: number, event: Event): ValidationResult {
    const errors = [];
    
    // Basic validation
    if (score < 0) errors.push('Score cannot be negative');
    if (score > 200) errors.push('Score seems unreasonably high');
    
    // Event-specific validation
    if (event.type === 'disc-golf') {
      if (score < 30) errors.push('Disc golf score too low');
      if (score > 100) errors.push('Disc golf score too high');
    }
    
    if (event.type === 'golf') {
      if (score < 60) errors.push('Golf score too low');
      if (score > 130) errors.push('Golf score too high');
    }
    
    if (event.type === 'putt-putt') {
      if (score < 20) errors.push('Putt putt score too low');
      if (score > 80) errors.push('Putt putt score too high');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}
```

## Data Storage & Querying

### SQLite Schema Optimization

```sql
-- Indexes for fast leaderboard queries
CREATE INDEX idx_scores_tournament_event 
  ON scores(tournament_id, event_id);

CREATE INDEX idx_scores_player 
  ON scores(player_id);

-- View for fast leaderboard calculation
CREATE VIEW leaderboard_view AS
SELECT 
  p.id as player_id,
  p.name,
  t.id as tournament_id,
  SUM(s.score) as total_score,
  RANK() OVER (PARTITION BY t.id ORDER BY SUM(s.score)) as rank
FROM players p
JOIN scores s ON p.id = s.player_id
JOIN events e ON s.event_id = e.id
JOIN tournaments t ON e.tournament_id = t.id
GROUP BY p.id, t.id;
```

### Leaderboard Caching Strategy

- **Cache invalidation**: On every score update/delete
- **TTL**: 60 seconds (refresh every minute even without changes)
- **Key**: `leaderboard:{tournamentId}:{eventType}`
- **Implementation**: Simple in-memory map or Redis (future)

## Authentication & Authorization

### JWT Implementation

```typescript
// server/src/services/authService.ts

export class AuthService {
  private JWT_SECRET = process.env.JWT_SECRET;
  private REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET;
  
  generateTokens(user: User) {
    const accessToken = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      this.JWT_SECRET,
      { expiresIn: '15m' }
    );
    
    const refreshToken = jwt.sign(
      { id: user.id },
      this.REFRESH_TOKEN_SECRET,
      { expiresIn: '7d' }
    );
    
    return { accessToken, refreshToken };
  }
}
```

### Role-Based Access Control

```typescript
// server/src/middleware/auth.ts

export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  const token = req.cookies.accessToken;
  if (!token) throw new UnauthorizedError();
  
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    throw new UnauthorizedError();
  }
};

export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  requireAuth(req, res, () => {
    if (req.user.role !== 'admin') {
      throw new ForbiddenError('Admin access required');
    }
    next();
  });
};
```

### Frontend Token Management

```typescript
// frontend/src/services/api.ts

import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true  // Send cookies with requests
});

api.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401) {
      // Token expired, refresh
      try {
        await api.post('/api/auth/refresh');
        // Retry original request
        return api(error.config);
      } catch {
        // Redirect to login
        window.location.href = '/login';
      }
    }
    throw error;
  }
);

export default api;
```

## Deployment Strategy

### Local Development
- Docker Compose with frontend, backend, SQLite services
- Hot reload for both frontend and backend
- `.env.local` for configuration

### Production Deployment
- Containerize frontend and backend
- SQLite file backed up regularly
- Environment variables via secrets management
- Consider hosting on: Heroku, Railway, Fly.io, or self-hosted

### Database Backups
- Scheduled SQLite backups
- Multiple backup copies (daily, weekly, monthly)
- Backup before each tournament

## Testing Strategy

### Backend Testing
- Unit tests for services (odds calculation, validation)
- Integration tests for API endpoints
- Database tests with test fixtures

### Frontend Testing
- Component tests for scoring, leaderboards
- Integration tests for user flows
- E2E tests (future: Playwright/Cypress)

### Test Data
- Seed tournament data for development
- Pre-populated player profiles
- Historical tournament results for comparison
