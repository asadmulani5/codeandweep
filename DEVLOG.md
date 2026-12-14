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
