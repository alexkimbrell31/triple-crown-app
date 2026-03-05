# Triple Crown App - Architecture

## System Architecture

### High-Level Overview
```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend (Web)                           │
│  Next.js 15 + React 19 + TypeScript + Material-UI               │
│  ├─ Live Scoring Interface                                       │
│  ├─ Leaderboards                                                 │
│  ├─ Historical Results                                           │
│  └─ User Profiles                                                │
└──────────────────────────┬──────────────────────────────────────┘
                           │ REST API + Polling
┌──────────────────────────▼──────────────────────────────────────┐
│                     Backend (Node.js)                            │
│  Express.js + TypeScript                                         │
│  ├─ Authentication Service (JWT)                                │
│  ├─ Score Management API                                         │
│  ├─ Tournament API                                               │
│  ├─ Analytics Engine (Odds Calculation)                          │
│  └─ User Management API                                          │
└──────────────────────────┬──────────────────────────────────────┘
                           │ SQL
┌──────────────────────────▼──────────────────────────────────────┐
│                      SQLite Database                             │
│  ├─ Players Table                                                │
│  ├─ Tournaments Table                                            │
│  ├─ Events Table                                                 │
│  ├─ Scores Table                                                 │
│  └─ Results Table                                                │
└──────────────────────────────────────────────────────────────────┘
```

## Frontend Architecture

### Folder Structure
```
frontend/
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── scoring/         # Live scoring pages
│   │   ├── leaderboard/     # Results and standings
│   │   ├── history/         # Historical results
│   │   ├── profile/         # User profiles
│   │   └── admin/           # Admin panel
│   ├── components/          # Reusable React components
│   │   ├── auth/            # Login, signup components
│   │   ├── scoring/         # Scoring-related components
│   │   ├── leaderboard/     # Leaderboard components
│   │   └── common/          # Shared components (nav, layout)
│   ├── hooks/               # Custom React hooks
│   │   ├── useAuth.ts
│   │   ├── useScores.ts
│   │   └── usePolling.ts
│   ├── services/            # API clients
│   │   └── api.ts           # Axios instance and endpoints
│   ├── types/               # TypeScript types
│   ├── utils/               # Utility functions
│   ├── styles/              # Global styles
│   └── lib/                 # Library configs
```

### Key Components
- **Authentication**: Login/Signup pages with JWT handling
- **Scoring Dashboard**: Real-time score input interface
- **Leaderboard**: Per-event and overall standings
- **Admin Panel**: Score management and tournament admin
- **History/Results**: Past tournaments and player stats
- **User Profile**: Personal stats and tournament history

## Backend Architecture

### Folder Structure
```
server/
├── src/
│   ├── index.ts             # Entry point
│   ├── config/              # Configuration (DB, auth, etc.)
│   ├── models/              # Data models
│   │   ├── User.ts
│   │   ├── Tournament.ts
│   │   ├── Event.ts
│   │   └── Score.ts
│   ├── routes/              # API routes
│   │   ├── auth.ts
│   │   ├── tournaments.ts
│   │   ├── scores.ts
│   │   └── users.ts
│   ├── controllers/         # Route handlers
│   │   ├── authController.ts
│   │   ├── scoreController.ts
│   │   └── analyticsController.ts
│   ├── services/            # Business logic
│   │   ├── authService.ts
│   │   ├── scoreService.ts
│   │   ├── analyticsService.ts
│   │   └── oddCalculationService.ts
│   ├── middleware/          # Express middleware
│   │   ├── auth.ts          # JWT verification
│   │   └── errorHandler.ts
│   ├── db/                  # Database
│   │   ├── init.ts          # DB initialization
│   │   ├── migrations/      # Schema migrations
│   │   └── queries.ts       # Raw query helpers
│   └── types/               # TypeScript types
└── .env.example
```

### API Endpoints

#### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh JWT token
- `POST /api/auth/logout` - Logout

#### Users
- `GET /api/users/me` - Get current user profile
- `GET /api/users/:id` - Get user profile
- `PUT /api/users/:id` - Update user profile (admin only)
- `GET /api/users` - List all players (admin only)

#### Tournaments
- `GET /api/tournaments` - List all tournaments
- `GET /api/tournaments/:id` - Get tournament details
- `POST /api/tournaments` - Create tournament (admin only)
- `PUT /api/tournaments/:id` - Update tournament (admin only)

#### Events
- `GET /api/tournaments/:tourId/events` - List tournament events
- `GET /api/events/:id` - Get event details
- `POST /api/events` - Create event (admin only)

#### Scores
- `POST /api/scores` - Submit/update score (player or admin)
- `GET /api/tournaments/:tourId/scores` - Get all scores for tournament
- `GET /api/tournaments/:tourId/leaderboard` - Get leaderboard
- `DELETE /api/scores/:id` - Delete score (admin only)

#### Analytics
- `GET /api/analytics/odds/:tourId` - Get win probabilities
- `GET /api/analytics/player/:userId/history` - Get player statistics
- `GET /api/analytics/tournament/:tourId/stats` - Get tournament stats

## Database Schema

### Core Tables
1. **users** - Player and admin accounts
2. **tournaments** - Annual events
3. **events** - Individual competitions (disc golf, golf, putt putt)
4. **scores** - Individual score entries
5. **tournament_results** - Final results and rankings

### Key Relationships
- Users → Tournaments (many-to-many through participation)
- Tournaments → Events (one-to-many)
- Events → Scores (one-to-many)
- Users → Scores (one-to-many)

## Data Flow

### Live Scoring Flow
1. Admin/Player inputs score through UI
2. Frontend sends POST request to backend
3. Backend validates and stores in SQLite
4. Response sent back to frontend
5. Frontend updates UI and triggers leaderboard refresh

### Leaderboard Update Flow
1. Frontend polls `/api/tournaments/{id}/leaderboard` every 30 seconds
2. Backend queries scores and calculates standings
3. Frontend updates display

### Odds Calculation Flow
1. Real-time trigger when scores change or event completes
2. Analytics service calculates remaining stroke deficit
3. Statistical model computes win probability
4. Frontend retrieves and displays odds via `/api/analytics/odds/{tourId}`

## Technology Stack

### Frontend
- **Framework**: Next.js 15 + React 19
- **Language**: TypeScript
- **UI Library**: Material-UI
- **API Client**: Axios
- **Forms**: React Hook Form + Yup validation
- **State Management**: React Context + Hooks
- **Testing**: Jest + React Testing Library

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: SQLite3
- **Authentication**: JWT (jsonwebtoken)
- **Validation**: Express-validator
- **Testing**: Jest
- **Database Migration**: Custom SQL scripts

### DevOps
- **Docker**: Containerized frontend and backend
- **Docker Compose**: Local development orchestration
- **Deployment**: Ready for Heroku/Cloud Run

## Security Considerations

1. **Authentication**: JWT tokens with secure storage (httpOnly cookies)
2. **Authorization**: Role-based access control (Player/Admin)
3. **Input Validation**: Request validation on all endpoints
4. **CORS**: Configured for frontend domain
5. **Environment Variables**: Sensitive config via .env
6. **Password Hashing**: bcrypt for password storage
7. **API Rate Limiting**: Optional for future scaling

## Scalability Notes

- **Current Scale**: 10-15 users, sufficient for SQLite
- **Polling Strategy**: 30-60 second intervals for live updates (no WebSockets needed yet)
- **Future Options**: WebSockets for real-time updates if needed
- **Database**: SQLite adequate for small dataset; migration to PostgreSQL if needed
