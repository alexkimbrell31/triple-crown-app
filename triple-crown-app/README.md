# Triple Crown Scoring Platform

A comprehensive web application for managing annual tournament scoring, historical tracking, and real-time analytics for the Triple Crown competition.

## Project Structure

```
triple-crown-app/
├── frontend/              # Next.js 15 + React 19 frontend
│   ├── src/
│   │   ├── app/          # Next.js app directory
│   │   ├── components/   # React components
│   │   ├── contexts/     # React contexts (Auth, etc.)
│   │   ├── hooks/        # Custom hooks
│   │   ├── services/     # API client
│   │   ├── types/        # TypeScript types
│   │   └── utils/        # Utility functions
│   └── package.json
│
├── server/                # Express.js backend
│   ├── src/
│   │   ├── config/       # Configuration
│   │   ├── controllers/  # Route handlers
│   │   ├── db/           # Database setup & queries
│   │   ├── middleware/   # Express middleware
│   │   ├── routes/       # API routes
│   │   ├── services/     # Business logic
│   │   ├── types/        # TypeScript types
│   │   └── index.ts      # Entry point
│   └── package.json
│
├── planning/              # Project documentation
│   ├── project-goals.md
│   ├── architecture.md
│   ├── features.md
│   └── technical-approaches.md
│
├── docker-compose.yml     # Local development orchestration
├── Dockerfile             # Multi-stage build for both frontend & backend
└── README.md
```

## Features

### Phase 1 (MVP)
- ✅ User authentication (Player & Admin roles)
- ✅ Tournament management
- ✅ Live scoring interface
- ✅ Leaderboards (per-event and overall)
- ✅ Admin score management
- ✅ Historical results tracking

### Phase 2 (In Development)
- Real-time win probability calculations
- Player statistics and career tracking
- Tournament analytics and records
- Advanced odds modeling

### Future Enhancements
- Mobile iOS app
- Push notifications
- Photo gallery
- Player messaging
- Advanced analytics dashboard

## Tech Stack

### Frontend
- **Framework**: Next.js 15
- **Library**: React 19
- **Language**: TypeScript
- **UI Framework**: Material-UI
- **HTTP Client**: Axios
- **Forms**: React Hook Form + Yup validation
- **State Management**: React Context + Hooks

### Backend
- **Runtime**: Node.js 20
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: SQLite3
- **Authentication**: JWT + bcrypt
- **Validation**: express-validator

### DevOps
- **Containerization**: Docker
- **Orchestration**: Docker Compose
- **Package Manager**: npm/yarn

## Getting Started

### Prerequisites
- Node.js 20+
- Docker & Docker Compose (for containerized development)
- npm or yarn

### Quick Start with Docker

```bash
# Clone the repository
git clone <repo-url>
cd triple-crown-app

# Copy environment files
cp frontend/.env.example frontend/.env.local
cp server/.env.example server/.env

# Start both frontend and backend with Docker Compose
docker-compose up -d

# Frontend will be available at http://localhost:3000
# Backend API at http://localhost:3001/api
```

### Local Development (Without Docker)

#### Frontend
```bash
cd frontend
npm install
npm run dev
# Frontend runs on http://localhost:3000
```

#### Backend
```bash
cd server
npm install
npm run dev
# Backend runs on http://localhost:3001
```

## Environment Variables

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

### Backend (.env)
```
NODE_ENV=development
PORT=3001
DATABASE_PATH=./data/triple_crown.db
JWT_SECRET=your-super-secret-jwt-key-change-in-production
REFRESH_TOKEN_SECRET=your-super-secret-refresh-token-key-change-in-production
CORS_ORIGIN=http://localhost:3000
```

## Available Scripts

### Frontend
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm run type-check` - Run TypeScript type checking

### Backend
- `npm run dev` - Start development server with hot reload
- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm test` - Run test suite
- `npm run migrate` - Run database migrations

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh JWT token
- `POST /api/auth/logout` - Logout user

### Tournaments
- `GET /api/tournaments` - List all tournaments
- `GET /api/tournaments/:id` - Get tournament details
- `POST /api/tournaments` - Create tournament (admin only)
- `PUT /api/tournaments/:id` - Update tournament (admin only)

### Scoring
- `POST /api/scores` - Submit/update score
- `GET /api/tournaments/:id/leaderboard` - Get leaderboard
- `GET /api/tournaments/:id/scores` - Get all scores
- `DELETE /api/scores/:id` - Delete score (admin only)

### Users
- `GET /api/users/me` - Get current user
- `GET /api/users/:id` - Get user profile
- `GET /api/users` - List all users (admin only)

### Analytics
- `GET /api/analytics/odds/:tourId` - Get win probabilities
- `GET /api/analytics/player/:userId/history` - Get player stats
- `GET /api/analytics/tournament/:tourId/stats` - Get tournament stats

## Database Schema

The application uses SQLite with the following main tables:
- **users** - Player and admin accounts
- **tournaments** - Annual tournament events
- **events** - Individual competitions (disc golf, golf, putt putt)
- **scores** - Individual score entries

See [architecture.md](planning/architecture.md) for detailed schema information.

## Contributing

1. Create a feature branch
2. Make your changes
3. Ensure code passes linting and type checking
4. Submit a pull request

## Future Roadmap

1. **Real-time Updates** - WebSocket support for live score updates
2. **Mobile App** - Native iOS app with offline support
3. **Advanced Analytics** - Machine learning for prediction models
4. **Cloud Deployment** - Kubernetes configuration, cloud hosting setup
5. **Performance Optimization** - Database indexing, query optimization
6. **Testing** - Comprehensive unit and integration test coverage

## Documentation

- [Project Goals](planning/project-goals.md) - Overview and objectives
- [Architecture](planning/architecture.md) - System design and technical decisions
- [Features](planning/features.md) - Detailed feature specifications
- [Technical Approaches](planning/technical-approaches.md) - Implementation details and patterns

## Support

For issues, questions, or suggestions, please open an issue or contact the project maintainer.

## License

MIT
