import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { runPython } from "./runner.js";
import { problems } from "./problems.js";
import { judge } from "./judge.js";
import { reviewCode, coachingSummary } from "./reviewer.js";
import { prisma } from "./db.js";
import { authRouter, loadUser, requireAuth } from "./auth.js";
import { profileRouter, coachingRoute } from "./profileRoutes.js";
export const app = express();

// Tests replace these to avoid Docker and the Claude API.
export const deps = { judge, reviewCode, coachingSummary };


app.use(helmet({ crossOriginResourcePolicy: { policy: "same-site" } }));
app.use(cors({ origin: "http://localhost:3000", credentials: true }));
// Code is capped at 10000 characters; 64kb leaves room for multibyte characters and JSON escaping.
app.use(express.json({ limit: "64kb" }));
app.use(cookieParser());
app.use(loadUser);
app.use("/auth", authRouter);
profileRouter.get("/coaching", coachingRoute(deps));
app.use("/profile", profileRouter);

// Each submit costs a Docker container and a Claude call, so cap it per user.
export const SUBMIT_LIMIT = 20;
const submitLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: SUBMIT_LIMIT,
  keyGenerator: (req) => `user-${req.user.id}`,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "too many submissions, wait a few minutes and try again" },
});

// /run needs no login, so limit it per IP.
const runLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "too many runs, wait a few minutes and try again" },
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/run", runLimiter, async (req, res) => {
  const { code } = req.body ?? {};

  if (typeof code !== "string" || code.length === 0 || code.length > 10000) {
    return res.status(400).json({ error: "code must be a string of 1-10000 characters" });
  }

  const result = await runPython(code);
  res.json(result);
});

app.get("/problems", (req, res) => {
  res.json(
    Object.entries(problems).map(([id, { title, difficulty }]) => ({ id, title, difficulty }))
  );
});

app.get("/problems/:id", (req, res) => {
  const problem = problems[req.params.id];
  if (!problem) return res.status(404).json({ error: "problem not found" });
  const { tests, skills, ...publicInfo } = problem;
  res.json({ ...publicInfo, examples: tests.slice(0, 2) });
});

app.post("/submit", requireAuth, submitLimiter, async (req, res) => {
  const { problemId, code } = req.body ?? {};
  const problem = problems[problemId];
  if (!problem) return res.status(404).json({ error: "problem not found" });
  if (typeof code !== "string" || code.length === 0 || code.length > 10000) {
    return res.status(400).json({ error: "code must be a string of 1-10000 characters" });
  }
  const result = await deps.judge(problem, code);

  let review = null;
  if (result.status !== "unavailable") try {
    review = await deps.reviewCode(problem, code, result);
  } catch (err) {
    console.error("AI review failed:", err.message);
  }

  let id = null;
  try {
    const saved = await prisma.submission.create({
      data: {
        userId: req.user.id,
        problemId,
        code,
        status: result.status,
        passed: result.passed ?? null,
        total: result.total ?? null,
        results: result,
        review: review ?? undefined,
        mistakeTags: review?.mistakeTags ?? [],
        tagged: Array.isArray(review?.mistakeTags),
      },
    });
    id = saved.id;
  } catch (err) {
    console.error("Saving submission failed:", err.message);
  }

  res.json({ ...result, review, id });
});

app.get("/submissions", requireAuth, async (req, res) => {
  const rows = await prisma.submission.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true, problemId: true, status: true, passed: true, total: true, createdAt: true,
      review: true, problem: { select: { title: true } },
    },
  });
  res.json(
    rows.map(({ review, problem, ...r }) => ({
      ...r,
      problemTitle: problem.title,
      verdict: review?.verdict ?? null,
    }))
  );
});

app.get("/submissions/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "invalid id" });
  const row = await prisma.submission.findFirst({
    where: { id, userId: req.user.id },
    include: { problem: { select: { title: true } } },
  });
  if (!row) return res.status(404).json({ error: "submission not found" });
  const { problem, ...rest } = row;
  res.json({ ...rest, problemTitle: problem.title });
});

// Express 5 would otherwise answer body-parser errors with an HTML page.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === "entity.too.large") return res.status(413).json({ error: "request body too large" });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "invalid JSON" });
  console.error("Unhandled error:", err.message);
  res.status(500).json({ error: "internal error" });
});
