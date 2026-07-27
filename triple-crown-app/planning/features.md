# Triple Crown App - Feature Breakdown

## Phase 1: Core Functionality (MVP)

### 1. Authentication & User Management

#### Signup/Registration
- **Endpoints**: `POST /api/auth/signup`
- **Frontend**: Signup form with validation
- **Fields**: Email, password, full name, role (player/admin)
- **Rules**:
  - Email must be unique
  - Password minimum 8 characters
  - Admin accounts created by existing admins only

#### Login
- **Endpoints**: `POST /api/auth/login`
- **Frontend**: Login form with email/password
- **Response**: JWT token (stored in httpOnly cookie)
- **Features**: Remember me option, forgot password link (for future)

#### User Profiles
- **Endpoint**: `GET /api/users/me`, `GET /api/users/:id`
- **Frontend**: Profile page showing:
  - User info (name, email)
  - Tournament history
  - Career statistics
  - Personal records

### 2. Tournament Management

#### Tournament Creation (Admin Only)
- **Endpoint**: `POST /api/tournaments`
- **Fields**: Name, year, date, location, status (planning/active/completed)
- **Default**: Create 3 events (disc golf, golf, putt putt)

#### Tournament Listing
- **Endpoint**: `GET /api/tournaments`
- **Features**: 
  - Sort by year (newest first)
  - Filter by status
  - Search by name

#### Tournament Details
- **Endpoint**: `GET /api/tournaments/:id`
- **Display**:
  - Event breakdown
  - Current leaderboard
  - Prize info
  - Participants

### 3. Live Scoring

#### Score Input Interface
- **Role**: Player/Admin
- **Features**:
  - Select tournament → event
  - Input score (number field)
  - Optional: notes/comments
  - Validation: Ensure score is valid number

#### Group Score Entry (Team Admin)
- **Role**: Admin (team captain)
- **Goal**: Let one admin enter scores for multiple players from a single scorecard screen
- **Features**:
  - Select tournament → event → team
  - Multi-player grid entry (rows = players, columns = holes or event score)
  - Fast keyboard flow (tab/enter across cells)
  - Save as draft or submit final
  - Validation highlights missing/invalid cells before submit
  - Show "last updated by" and timestamp per player row

#### Group Score Submission
- **Endpoint**: `POST /api/scores/group`
- **Request Body**:
  ```json
  {
    "tournamentId": "uuid",
    "eventId": "uuid",
    "teamId": "uuid",
    "enteredByAdminId": "uuid",
    "scores": [
      {
        "playerId": "uuid",
        "score": 72,
        "holeScores": [4, 5, 3, 4]
      }
    ],
    "timestamp": "ISO8601"
  }
  ```
- **Response**: Confirmation with updated player and team standings

#### Score Submission
- **Endpoint**: `POST /api/scores`
- **Request Body**: 
  ```json
  {
    "tournamentId": "uuid",
    "eventId": "uuid",
    "playerId": "uuid",
    "score": 72,
    "timestamp": "ISO8601"
  }
  ```
- **Response**: Confirmation with updated leaderboard

#### Score Corrections (Admin Only)
- **Endpoint**: `PUT /api/scores/:id`, `DELETE /api/scores/:id`
- **Features**:
  - Audit trail of changes
  - Admin can view/edit/delete any score
  - Confirmation dialog before deletion
  - Leaderboard updates immediately

#### Real-Time Score Updates
- **Frontend Polling**: Poll `/api/tournaments/:tourId/leaderboard` every 30 seconds
- **Triggers**: 
  - After each score submission
  - During admin score edits
  - Per-event and overall standings
  - Team points and projected points

### 4. Leaderboards & Results

#### Multi-Player Scorecard View (Triple Crown)
- **Frontend Views**:
  - Side-by-side scorecards for selected players
  - Split view by event (disc golf, golf, putt putt)
  - Sticky summary row for total strokes and event rank
  - Toggle between "hole-by-hole" and "totals only"
- **Filters/Controls**:
  - Select players (2-N)
  - Filter by team
  - Sort by current rank or team
- **Use Cases**:
  - Captains comparing teammates live
  - Spectators tracking head-to-head groups

#### Per-Event Leaderboard
- **Endpoint**: `GET /api/tournaments/:tourId/leaderboard?event=disc-golf`
- **Display**:
  - Rank, Player Name, Score
  - Highlight current player
  - Show delta from leader

#### Overall Tournament Leaderboard
- **Endpoint**: `GET /api/tournaments/:tourId/leaderboard`
- **Display**:
  - Combined score across all 3 events
  - Rank, Player Name, Total Score
  - Individual event scores visible on hover/expansion

#### Team Points Standings (Live + Projection)
- **Endpoints**:
  - `GET /api/tournaments/:tourId/team-standings`
  - `GET /api/tournaments/:tourId/team-standings/projection`
- **Display**:
  - Team name, current points, projected points if current scores hold
  - Example: Team Sam = 3 current points, 5 projected points
  - Delta indicator: `+2` or `-1` vs current
  - "Scenarios" panel showing what score changes would move points
- **Rules**:
  - Define point allocation per event placement (configurable)
  - Recalculate instantly when scores update
  - Projection clearly labeled as unofficial

#### Historical Results
- **Endpoint**: `GET /api/tournaments`
- **Features**:
  - List of past tournaments
  - Final rankings for each
  - Year-over-year comparison

### 5. Admin Panel

#### Admin Features
- **Access**: Admin-only routes `/admin/*`
- **Navigation**:
  - Dashboard (overview of current tournament)
  - Score Management
  - Tournament Management
  - User Management

#### Score Management
- **Features**:
  - Edit/delete any player's score
  - Batch import scores (future)
  - View score history/audit log

#### Tournament Admin
- **Features**:
  - Create new tournament
  - Manage events
  - Set tournament status
  - View statistics
  - Configure team point rules and tiebreakers

#### User Management
- **Features**:
  - List all players
  - Add/remove players from tournament
  - Promote users to admin
  - View user activity

## Phase 2: Analytics & Insights

### 1. Win Probability Calculations

#### Odds Display
- **Endpoint**: `GET /api/analytics/odds/:tourId`
- **Response**: Win probability for each player
- **Update Frequency**: Real-time (calculated on demand)

#### Calculation Logic
- **Metric**: Percentage chance to win from current position
- **Inputs**:
  - Current scores
  - Remaining holes/events
  - Average player performance
- **Simple Model** (Phase 1):
  - Per-event odds based on stroke deficit
  - Overall odds based on combined deficit

#### Display Features
- **Leaderboard**: Show win% next to each player
- **Detailed View**: Show odds for each remaining event
- **Historical**: Show how odds changed throughout tournament

### 2. Player Statistics

#### Career Stats
- **Endpoint**: `GET /api/analytics/player/:userId/history`
- **Metrics**:
  - Tournaments played
  - Average placement
  - Best score per event
  - Win rate
  - Streak (consecutive top 3 finishes)

#### Tournament-Specific Stats
- **Display per tournament**:
  - Final placement
  - Scores per event
  - Performance vs own average
  - Head-to-head vs other players

#### Trends
- **Year-over-year**: How player performance changes
- **Event Performance**: Which event is strongest
- **Improvement Tracking**: Progress over time

### 3. Tournament Statistics

#### Overall Stats
- **Endpoint**: `GET /api/analytics/tournament/:tourId/stats`
- **Metrics**:
  - Score averages per event
  - Most competitive event
  - Highest score, lowest score
  - Standard deviation

#### Records
- **Best scores** per event (all-time)
- **Closest finishes** (smallest margin)
- **Biggest comebacks** (worst position to win)
- **Streaks** (win streaks, consistency)

## Phase 2+: Advanced Features

### Push Notifications
- Alert players when tournament starts
- Notify of score updates
- Notify when odds change significantly

### Photo/Media Gallery
- Upload tournament photos
- Event highlights
- Team photos

### Messaging/Chat
- Player chat during tournament
- Discuss standings and odds
- Post-tournament discussions

### Mobile App
- Native iOS app (Phase 2)
- Same functionality as web
- Offline score caching
- Push notifications

### Advanced Analytics
- Machine learning for odds prediction
- Performance streaks and patterns
- Peer comparison tools
- Ranking system across tournaments

## User Flows

### Player User Flow
1. Login
2. View current tournament (if active)
3. View live leaderboard and win odds
4. View personal stats
5. View past tournaments
6. View player profiles (others)

### Admin User Flow
1. Login
2. Access admin panel
3. Manage tournament (create, edit, delete)
4. Input/edit scores during tournament
5. View analytics
6. Manage users
7. Generate reports
