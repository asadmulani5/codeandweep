import { Router } from "express";
import { prisma } from "./db.js";
import { problems } from "./problems.js";
import { buildProfile, pickPractice, WINDOW } from "./profile.js";
import { requireAuth } from "./auth.js";

const DAY_MS = 24 * 60 * 60 * 1000;

export const profileRouter = Router();
profileRouter.use(requireAuth);

async function loadProfile(userId) {
  const rows = await prisma.submission.findMany({
    where: { userId, tagged: true },
    orderBy: { createdAt: "desc" },
    take: WINDOW,
    select: { problemId: true, mistakeTags: true, problem: { select: { title: true } } },
  });
  return buildProfile(rows.map(({ problem, ...r }) => ({ ...r, problemTitle: problem.title })));
}

profileRouter.get("/weaknesses", async (req, res) => {
  const profile = await loadProfile(req.user.id);
  const solved = await prisma.submission.findMany({
    where: { userId: req.user.id, status: "accepted" },
    distinct: ["problemId"],
    select: { problemId: true },
  });
  const solvedIds = new Set(solved.map((s) => s.problemId));
  res.json({
    ...profile,
    practiceNext: pickPractice(profile.tags[0]?.tag ?? null, problems, solvedIds),
  });
});

// Per-user in-flight guard so two quick page loads make one Claude call.
const inFlight = new Map();

// deps.coachingSummary is injected by app.js so tests can mock it.
export function coachingRoute(deps) {
  return async (req, res) => {
    const userId = req.user.id;
    const cached = await prisma.coachingSummary.findUnique({ where: { userId } });
    const fresh = cached && Date.now() - cached.generatedAt.getTime() < DAY_MS;
    if (fresh) return res.json({ text: cached.text, generatedAt: cached.generatedAt });

    const profile = await loadProfile(userId);
    if (profile.tags.length === 0) {
      return res.json({ text: cached?.text ?? null, generatedAt: cached?.generatedAt ?? null });
    }

    try {
      if (!inFlight.has(userId)) {
        const job = (async () => {
          const text = await deps.coachingSummary(profile);
          if (!text) throw new Error("empty summary");
          return prisma.coachingSummary.upsert({
            where: { userId },
            create: { userId, text },
            update: { text, generatedAt: new Date() },
          });
        })().finally(() => inFlight.delete(userId));
        inFlight.set(userId, job);
      }
      const saved = await inFlight.get(userId);
      res.json({ text: saved.text, generatedAt: saved.generatedAt });
    } catch (err) {
      console.error("Coaching summary failed:", err.message);
      // Fall back to the stale copy rather than showing nothing.
      res.json({ text: cached?.text ?? null, generatedAt: cached?.generatedAt ?? null });
    }
  };
}
