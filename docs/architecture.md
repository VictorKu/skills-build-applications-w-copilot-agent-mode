# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Use a shared React capability card component in `src/components/CapabilityCard.tsx` to handle API loading, empty, success, and error states, while individual capability components configure their endpoint and response rendering. Fetch through `src/api/client.ts` so relative `/api` paths use the Vite proxy and can be overridden with `VITE_API_BASE_URL`.
- Logic tier decision: Keep Express route handlers in `src/routes/api.ts` responsible for HTTP mapping and `src/services/octofitService.ts` responsible for validation and business behavior. Return deliberate `4xx` responses for malformed input and missing references.
- Data tier decision: Keep Mongoose validation in the schemas under `src/models`, use stable upserts in `src/scripts/seed.ts`, and preserve unrelated application data while correcting demo fixture memberships.
- Activity tracking approach: Validate `userId`, `teamId`, `type`, and `minutes`; verify both referenced records exist; calculate positive points from the submitted minutes and set the current date when `occurredAt` is not supplied.
- Team management approach: Validate `name` and `mascot`, default `members` to an empty array, verify submitted member IDs exist, create the team, and set those users' team reference to the created team.
- Leaderboard approach: Aggregate activity points by team with MongoDB, sort totals highest first, resolve team names, and assign a 1-based rank to each result.
- Workout suggestions approach: Resolve the user by email, inspect recent activities to infer a focus, prefer a matching workout when available, and include a reason describing the activity or fitness pattern. Return a deliberate `404` for an unknown user.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Validates required Mongoose fields, team member defaults, and idempotent seed behavior.
  - Result: 5/5 tests passed.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Validates activity and team creation, deliberate `4xx` input responses, leaderboard ordering, and workout matching.
  - Result: 4/4 tests passed.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Validates API-backed activity, team, leaderboard, and workout rendering plus loading, empty, success, and accessible error states.
  - Result: 15/15 tests passed.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Runs the TypeScript type-check.
  - Result: passed.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Runs TypeScript validation and creates the Vite production bundle.
  - Result: passed.
  
