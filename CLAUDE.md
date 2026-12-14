# CodeAndWeep — agent instructions

## What this is
AI mock interview platform. User writes Python in a Monaco editor, backend runs it in a Docker sandbox against hidden tests, then Claude reviews it like an interviewer (verdict, complexity, strengths, issues, follow-up).

## Layout
- backend/ — Node 24, Express 5, ES modules. index.js (routes), runner.js (Docker sandbox), judge.js (test harness), problems.js (problem bank), reviewer.js (Claude review).
- frontend/ — Next.js 16 App Router, JavaScript, Tailwind, @monaco-editor/react. Page: src/app/page.js.
- DEVLOG.md — day-by-day build log. README.md — first person, plain, no marketing language.

## Run
- Docker Desktop must be running.
- backend: cd backend && npm run dev (port 4000, loads backend/.env)
- frontend: cd frontend && npm run dev (port 3000). Always open http://localhost:3000, not the network IP.

## Rules
- NEVER read, print, edit, or commit backend/.env. Secrets stay there.
- Keep every Docker sandbox flag in runner.js (--network none, --memory, --cpus, --pids-limit, --init, timeout, kill-by-name). Never weaken the sandbox.
- User code is untrusted. Keep the prompt-injection guard in reviewer.js.
- Small, atomic commits with conventional messages (feat:, fix:, chore:, docs:, test:). Push after each finished step.
- Before committing: run the code, test the feature end to end, make sure nothing that worked before is broken.
- After each finished step, add a short dated entry to DEVLOG.md and update the "Next up" list in README.md.
- Keep README.md in a plain first-person voice. No buzzwords.
- Ask me before anything destructive, anything that costs money, or anything needing an account I must create.
- Explain what you built in a few sentences at the end.
