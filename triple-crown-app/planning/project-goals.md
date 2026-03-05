# Triple Crown App - Project Goals

## Overview
A web and mobile application to manage the annual Triple Crown tournament scoring, track historical results, and provide real-time analytics and win probability calculations.

## Tournament Details
- **Annual Event**: One weekend per year
- **Number of Players**: 10-15 friends
- **Events**: 3-event competition (Disc Golf, Golf, Putt Putt)
- **Scoring**: Stroke-based scoring across all events, totaled for overall winner
- **Duration**: Single weekend tournament with potentially real-time scoring updates

## Primary Goals

### 1. Live Scoring During Tournament
- Real-time score input and updates during active events
- View current leaderboards for each event
- Support for score corrections by admin users
- Clear visibility of player standings throughout the weekend

### 2. Historical Tracking & Analytics
- Store all tournament data from multiple years
- View past tournament results and winners
- Compare player performance across years
- Track individual player statistics and trends
- Generate historical records and achievements

### 3. Real-Time Odds/Probability Calculations
- Calculate win probability percentages during active tournament
- Update odds after each event completes
- Display odds from player perspective
- Help players understand their remaining chances
- Support for mid-event probability updates

### 4. User & Admin Accounts
- Player accounts: view own scores, rankings, and historical stats
- Admin accounts: full score management (add, update, delete scores for any player)
- Authentication & authorization system
- Session management

## Technical Requirements

### Performance Constraints
- Small user base (10-15 concurrent users max)
- SQLite database sufficient (no need for enterprise DB)
- Simple deployment requirements
- Fast response times for live scoring

### Feature Roadmap - Phase 1 (Web)
1. Basic authentication (login/signup)
2. Live scoring for active tournaments
3. Leaderboard display (per-event and overall)
4. Admin panel for score management
5. Historical results view

### Feature Roadmap - Phase 2 (iOS App)
- Native iOS app with same functionality
- Offline score caching
- Push notifications for tournament updates

### Future Enhancements
- Advanced analytics dashboards
- Player streaks and performance trends
- Photo/media gallery from tournaments
- Chat/messaging between players
- Mobile app (iOS and Android)
- Captain accounts so that a single player can add scores for all players in their group
