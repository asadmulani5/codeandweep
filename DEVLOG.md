# Dev Log

## Oct 27, 2026
- Built Express server with /health route (Express 5, Node 24)
- Docker sandbox flags: --network none, --memory 128m, --cpus 0.5
- Attacks tested: network blocked, memory bomb killed (137), infinite loop killed (137)
- Bug found: plain timeout hung because PID 1 ignores signals; fixed with --init and timeout -s KILL
- Lesson: kill containers by name or ID, never all at once

## Nov 11, 2026
- Built runner.js: Node spawns Docker with sandbox flags, sends code via stdin
- Added POST /run endpoint with input validation (400 on bad input)
- Tested: print(2+3) returns 5; infinite loop killed at 5s (137)
- Learned: exit codes 0/1/125/137, command injection prevention, Promises

- Built judge.js: harness runs user function against tests in one container
- Random result marker blocks fake output; try/except per test
- Added GET /problems/:id (hides tests, shows 2 examples) and POST /submit
- Tested: correct Two Sum = accepted 4/4; cheat = wrong_answer 2/4

- Known issue: npm audit flags dompurify (critical) via monaco-editor; no patched Monaco release yet. Low risk (editor only shows user's own code). Revisit before deploy.

- Frontend: Next.js 16 page with Monaco editor, fetches problem and submits to backend
- Enabled CORS for localhost:3000 only
- Set page title to CodeAndWeep
- MVP loop works end to end: write code in browser, judged in Docker, verdict shown

## Nov 12, 2026
- Added Claude (Haiku 5.5) AI reviewer: verdict, complexity, strengths, issues, follow-up
- API key stored in backend/.env (git-ignored), loaded via node --env-file
- Graceful fallback: test results still return if AI review fails
- Prompt-injection guard in system prompt
- Frontend ReviewPanel shows interviewer feedback

## Dec 13, 2026
- Added 7 more problems (valid-parentheses, contains-duplicate, valid-anagram, best-time-to-buy-and-sell-stock, maximum-subarray, binary-search, merge-intervals), each with at least 6 tests including edge cases
- Added npm run verify: runs a reference solution for every problem through the real judge and fails if any test doesn't pass. Reference solutions live in the script, not in problems.js
- Added GET /problems (id, title, difficulty only, no tests)
- Frontend: home page lists problems with difficulty badges; editor UI moved to /problems/[id] and loads that problem's starter code
- Learned: this Next.js version has Cache Components on, so reading params needs a Suspense boundary. The route is a small server page that awaits params, plus a client ProblemView

## Dec 14, 2026
- Added Postgres (docker-compose.yml, postgres:16-alpine, named volume) and backend/.env.example
- Added Prisma 7 with Problem and Submission models. Problems are upserted from problems.js on server start and by npm run db:seed. problems.js stays the source of truth
- /submit now saves every result (including the review) and returns the submission id. If the save fails the response still goes out
- Added GET /submissions (latest 50) and GET /submissions/:id
- Frontend: /history list and /history/[id] detail with code, test results and review. Moved ResultPanel and ReviewPanel into components/Panels.js so both pages share them
- Learned: Prisma 7 needs a driver adapter (@prisma/adapter-pg) and keeps the DB url in prisma.config.ts. The CLI does not read .env itself, so the db scripts use node --env-file

## Dec 15, 2026
- Added User model (unique email, bcrypt hash) and Submission.userId. Old submissions with no owner stay in the table but every query filters by userId, so nobody sees them
- Added POST /auth/signup, /auth/login, /auth/logout and GET /auth/me. Session is a 7 day JWT in an httpOnly, sameSite=lax cookie. The server refuses to start without a JWT_SECRET of 32+ characters
- /submit, /submissions and /submissions/:id require login. Another user's submission returns 404, not 403
- Validation: email format, password 8 to 72 bytes (bcrypt ignores the rest). Rate limits: 10 signup/login attempts per 15 minutes per IP, 300 requests per 15 minutes on all /auth routes
- CORS now allows credentials from http://localhost:3000 only. All frontend calls go through lib/api.js, which sends cookies
- Frontend: login and signup pages, header with email and log out, /history redirects to /login and back
- Tests: npm test runs 9 checks, including that two users cannot see each other's history. Used bcryptjs instead of bcrypt because native installs are blocked here

## Dec 17, 2026
- Verified login isolation through the real /submit route with the judge and Claude mocked (app.js exports a `deps` object the tests override). New tests: unauthenticated /submit and /submissions are rejected and save nothing, two users never see each other's submissions, a userId in the request body is ignored, ownerless legacy rows are never returned. Nothing needed fixing
- Weakness profile. reviewer.js now asks Claude for "mistakeTags" from a fixed list of 9; unknown tags are dropped before saving. Submission got `mistakeTags` and a `tagged` flag (false for old rows and failed reviews, so "no mistakes" is never confused with "not reviewed"). Migration 20261217000000
- GET /profile/weaknesses: counts per tag over the last 20 tagged submissions, trend (last 5 vs the earlier ones, 20 point swing in share of submissions), worst problem per tag, and a "practice next" pick. Each problem in problems.js now lists which tags it practices
- GET /profile/coaching: Claude writes a short note from tag counts only, never code. Cached per user in CoachingSummary, regenerated at most once a day, stale copy served if Claude fails
- Frontend: /profile page and a Profile link in the header
- Tests: 21 now (tag cleaning, aggregation, endpoints, cache behaviour, no code in the coaching input)

## Dec 17, 2026 (hardening)
- helmet on every response, JSON body limit of 64kb (code is capped at 10000 characters, the rest is room for multibyte text and escaping), and JSON error responses for oversized or malformed bodies instead of Express's HTML page
- Claude calls time out after 30 seconds with one retry, so a hung call cannot hold a request open. The client is now created on first use, so tests and CI need no API key
- /submit is limited to 20 per 10 minutes per user (each one costs a container and a Claude call). /run needs no login, so it is limited to 30 per 10 minutes per IP
- Frontend lint was already clean. Tests: 24

## Dec 17, 2026 (CI)
- GitHub Actions workflow on every push: backend job (Postgres 16 service, npm ci, migrate, tests with Docker and Claude mocked) and frontend job (npm ci, lint, build). The backend npm scripts now use --env-file-if-exists so they run in CI with no .env

## Dec 17, 2026 (README)
- README now covers the profile page, the hardening and CI. Next up list updated: repeat-mistake tracking is done, deploying and a longer trend chart are what's left
- Added a profile page screenshot and a short "Weakness profile" section to the README
- Added .claude/settings.json with includeCoAuthoredBy set to false, so commits and PRs no longer carry Claude attribution lines
