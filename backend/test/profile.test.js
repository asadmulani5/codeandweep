import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

process.env.JWT_SECRET ||= "test-secret-test-secret-test-secret-1234";
const { app, deps } = await import("../app.js");
const { prisma, syncProblems } = await import("../db.js");
const { problems } = await import("../problems.js");
const { parseReview, cleanTags, MISTAKE_TAGS } = await import("../reviewer.js");
const { buildProfile, pickPractice } = await import("../profile.js");

test("reviewer keeps only allowed tags and drops unknown ones", () => {
  const r = parseReview('```json\n{"verdict":"Hire","mistakeTags":["edge-cases","made-up","edge-cases",42]}\n```');
  assert.deepEqual(r.mistakeTags, ["edge-cases"]);
  assert.deepEqual(parseReview('{"verdict":"Hire"}').mistakeTags, []);
  assert.deepEqual(cleanTags("edge-cases"), []);
  assert.deepEqual(cleanTags([...MISTAKE_TAGS]), MISTAKE_TAGS);
  assert.throws(() => parseReview("[]"));
});

const row = (problemId, tags) => ({ problemId, problemTitle: problemId.toUpperCase(), mistakeTags: tags });

test("buildProfile counts tags, trend and worst problem", () => {
  // newest first: last 5 have edge-cases every time, the earlier 10 never do
  const rows = [
    ...Array.from({ length: 5 }, () => row("p1", ["edge-cases"])),
    ...Array.from({ length: 10 }, () => row("p2", ["off-by-one"])),
    ...Array.from({ length: 5 }, () => row("p3", [])),
    row("old", ["edge-cases"]), // 21st row is outside the window
  ];
  const p = buildProfile(rows);
  assert.equal(p.submissionsAnalyzed, 20);
  const edge = p.tags.find((t) => t.tag === "edge-cases");
  assert.equal(edge.count, 5);
  assert.equal(edge.trend, "getting worse");
  assert.equal(edge.worstProblem.id, "p1");
  const off = p.tags.find((t) => t.tag === "off-by-one");
  assert.equal(off.count, 10);
  assert.equal(off.trend, "improving");
  assert.equal(p.tags[0].tag, "off-by-one");
  assert.equal(buildProfile([row("p1", ["edge-cases"])]).tags[0].trend, "not enough data");
  assert.deepEqual(buildProfile([]).tags, []);
});

test("pickPractice prefers an unsolved problem that targets the tag", () => {
  const pick = pickPractice("off-by-one", problems, new Set(["binary-search"]));
  assert.ok(problems[pick.id].skills.includes("off-by-one"));
  assert.notEqual(pick.id, "binary-search");
  assert.equal(pick.tag, "off-by-one");
  const all = new Set(Object.keys(problems));
  assert.equal(pickPractice("off-by-one", problems, all), null);
  const fallback = pickPractice("naming-readability", problems, new Set());
  assert.equal(fallback.tag, null);
});

const run = randomUUID().slice(0, 8);
const password = "correct-horse-battery";
let server, base, a, b, ua;

async function call(method, path, { body, cookie } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json(), cookie: res.headers.get("set-cookie")?.split(";")[0] };
}

before(async () => {
  await syncProblems(problems);
  server = app.listen(0);
  base = `http://localhost:${server.address().port}`;
  a = await call("POST", "/auth/signup", { body: { email: `prof-a-${run}@test.invalid`, password } });
  b = await call("POST", "/auth/signup", { body: { email: `prof-b-${run}@test.invalid`, password } });
  ua = await prisma.user.findUnique({ where: { email: `prof-a-${run}@test.invalid` } });
});

after(async () => {
  const where = { user: { email: { endsWith: `-${run}@test.invalid` } } };
  await prisma.submission.deleteMany({ where });
  await prisma.coachingSummary.deleteMany({ where });
  await prisma.user.deleteMany({ where: { email: { endsWith: `-${run}@test.invalid` } } });
  await prisma.$disconnect();
  server.close();
});

test("/submit stores only allowed tags from the review", async () => {
  deps.judge = async () => ({ status: "wrong_answer", passed: 0, total: 1, results: [{ passed: false }] });
  // reviewCode already cleans tags; this checks the route stores what it returns
  deps.reviewCode = async () => ({ verdict: "No Hire", mistakeTags: ["edge-cases", "off-by-one"] });
  const r = await call("POST", "/submit", { cookie: a.cookie, body: { problemId: "binary-search", code: `tagged-${run}` } });
  const saved = await prisma.submission.findUnique({ where: { id: r.json.id } });
  assert.deepEqual(saved.mistakeTags, ["edge-cases", "off-by-one"]);
  assert.equal(saved.tagged, true);

  deps.reviewCode = async () => { throw new Error("claude down"); };
  const r2 = await call("POST", "/submit", { cookie: a.cookie, body: { problemId: "binary-search", code: `untagged-${run}` } });
  const saved2 = await prisma.submission.findUnique({ where: { id: r2.json.id } });
  assert.equal(saved2.tagged, false);
  await prisma.submission.deleteMany({ where: { userId: ua.id } });
});

test("profile routes require login", async () => {
  assert.equal((await call("GET", "/profile/weaknesses")).status, 401);
  assert.equal((await call("GET", "/profile/coaching")).status, 401);
});

test("/profile/weaknesses aggregates only the caller's tagged submissions", async () => {
  const t0 = Date.now();
  const mk = (i, problemId, tags, status = "wrong_answer", tagged = true, userId = ua.id) =>
    prisma.submission.create({
      data: { userId, problemId, code: `secret-code-${run}`, status, mistakeTags: tags, tagged, createdAt: new Date(t0 - i * 1000) },
    });
  await mk(0, "binary-search", ["off-by-one", "edge-cases"]);
  await mk(1, "binary-search", ["off-by-one"]);
  await mk(2, "two-sum", ["edge-cases"], "accepted");
  await mk(3, "two-sum", [], "wrong_answer", false); // not tagged: ignored
  const ub = await prisma.user.findUnique({ where: { email: `prof-b-${run}@test.invalid` } });
  await mk(0, "merge-intervals", ["naming-readability"], "wrong_answer", true, ub.id);

  const w = (await call("GET", "/profile/weaknesses", { cookie: a.cookie })).json;
  assert.equal(w.submissionsAnalyzed, 3);
  assert.deepEqual(w.tags.map((t) => [t.tag, t.count]), [["edge-cases", 2], ["off-by-one", 2]]);
  assert.ok(!w.tags.some((t) => t.tag === "naming-readability"));
  const off = w.tags.find((t) => t.tag === "off-by-one");
  assert.equal(off.worstProblem.id, "binary-search");
  assert.equal(off.worstProblem.title, "Binary Search");
  // two-sum is solved, so the suggestion is another problem that practices edge-cases
  assert.notEqual(w.practiceNext.id, "two-sum");
  assert.ok(problems[w.practiceNext.id].skills.includes("edge-cases"));

  const wb = (await call("GET", "/profile/weaknesses", { cookie: b.cookie })).json;
  assert.deepEqual(wb.tags.map((t) => t.tag), ["naming-readability"]);
});

test("coaching summary is cached for a day, sends no code, and falls back when Claude fails", async () => {
  let calls = 0;
  let payload;
  deps.coachingSummary = async (profile) => { calls++; payload = JSON.stringify(profile); return `summary ${calls}`; };

  const first = (await call("GET", "/profile/coaching", { cookie: a.cookie })).json;
  assert.equal(first.text, "summary 1");
  assert.ok(!payload.includes("secret-code"));
  assert.ok(!payload.includes("code"));
  assert.equal((await call("GET", "/profile/coaching", { cookie: a.cookie })).json.text, "summary 1");
  assert.equal(calls, 1);

  // a different user gets their own summary
  assert.equal((await call("GET", "/profile/coaching", { cookie: b.cookie })).json.text, "summary 2");

  // older than a day: regenerated
  await prisma.coachingSummary.update({ where: { userId: ua.id }, data: { generatedAt: new Date(Date.now() - 25 * 3600 * 1000) } });
  assert.equal((await call("GET", "/profile/coaching", { cookie: a.cookie })).json.text, "summary 3");

  // stale and Claude down: serve the stale copy
  await prisma.coachingSummary.update({ where: { userId: ua.id }, data: { generatedAt: new Date(Date.now() - 25 * 3600 * 1000) } });
  deps.coachingSummary = async () => { throw new Error("claude down"); };
  const stale = await call("GET", "/profile/coaching", { cookie: a.cookie });
  assert.equal(stale.status, 200);
  assert.equal(stale.json.text, "summary 3");
});

test("coaching returns null text when there is nothing to analyze", async () => {
  const c = await call("POST", "/auth/signup", { body: { email: `prof-c-${run}@test.invalid`, password } });
  deps.coachingSummary = async () => { throw new Error("should not be called"); };
  assert.equal((await call("GET", "/profile/coaching", { cookie: c.cookie })).json.text, null);
});
