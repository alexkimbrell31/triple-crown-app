# Backend Plan

## Current Architecture Direction

The intended structure is a layered backend architecture:

1. Routes (`routes/`)  
	Define URL paths and HTTP methods, apply middleware, and route requests to controllers.
2. Controllers (`controllers/`)  
	Handle HTTP request/response concerns (input parsing, status codes, response format).
3. Services (`services/`)  
	Contain business logic (authentication flows, tournament rules, validation workflows).
4. Database Queries (`db/queries.ts` and related query modules)  
	Encapsulate SQL and direct database operations.

This means route files should generally call controller functions, and controllers should call services. Services then call query-layer functions for persistence.

---

## Role of `db/queries.ts`

`db/queries.ts` is responsible for reading/updating the database.  
It should stay focused on persistence logic, not HTTP or route concerns.

Current state: there is `UserQueries` implemented.

---

## Needed Scaffolding

Additional scaffolding is still needed before feature-complete API routing:

- `controllers/` is currently empty and needs controller modules such as:
  - `authController.ts`
  - `tournamentController.ts`
  - `scoreController.ts`
  - `userController.ts`
  - `analyticsController.ts`
- `routes/` currently has a health route and TODO stubs; needs route modules such as:
  - `authRoutes.ts`
  - `tournamentRoutes.ts`
  - `scoreRoutes.ts`
  - `userRoutes.ts`
  - `analyticsRoutes.ts`
- Query layer expansion beyond users:
  - `TournamentQueries`
  - `EventQueries`
  - `ScoreQueries`

---

## Example Request Flow

For login:

`POST /api/auth/login`  
→ `authRoutes.ts`  
→ `authController.ts`  
→ `authService.ts`  
→ `UserQueries.getUserByEmail()`

This keeps responsibilities clear and makes testing/maintenance easier.

---

## Practical Next Steps

1. Add `authController.ts` and `authRoutes.ts` first.
2. Wire auth routes in `routes/index.ts`.
3. Add tournament/event/score query classes.
4. Add corresponding controllers/routes for tournament + scoring APIs.
5. Add input validation + consistent error handling in controllers.

