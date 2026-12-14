import express from "express";
import cors from "cors";
import { runPython } from "./runner.js";
import { problems } from "./problems.js";
import { judge } from "./judge.js";
import { reviewCode } from "./reviewer.js";
import { prisma, syncProblems } from "./db.js";
const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/run", async (req, res) => {
  const { code } = req.body;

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
  const { tests, ...publicInfo } = problem;
  res.json({ ...publicInfo, examples: tests.slice(0, 2) });
});

app.post("/submit", async (req, res) => {
  const { problemId, code } = req.body;
  const problem = problems[problemId];
  if (!problem) return res.status(404).json({ error: "problem not found" });
  if (typeof code !== "string" || code.length === 0 || code.length > 10000) {
    return res.status(400).json({ error: "code must be a string of 1-10000 characters" });
  }
    const result = await judge(problem, code);

  let review = null;
  if (result.status !== "unavailable") try {
    review = await reviewCode(problem, code, result);
  } catch (err) {
    console.error("AI review failed:", err.message);
  }

  let id = null;
  try {
    const saved = await prisma.submission.create({
      data: {
        problemId,
        code,
        status: result.status,
        passed: result.passed ?? null,
        total: result.total ?? null,
        results: result,
        review: review ?? undefined,
      },
    });
    id = saved.id;
  } catch (err) {
    console.error("Saving submission failed:", err.message);
  }

  res.json({ ...result, review, id });
});

app.get("/submissions", async (req, res) => {
  const rows = await prisma.submission.findMany({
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

app.get("/submissions/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "invalid id" });
  const row = await prisma.submission.findUnique({
    where: { id },
    include: { problem: { select: { title: true } } },
  });
  if (!row) return res.status(404).json({ error: "submission not found" });
  const { problem, ...rest } = row;
  res.json({ ...rest, problemTitle: problem.title });
});

await syncProblems(problems);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});