import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

process.env.JWT_SECRET ||= "test-secret-test-secret-test-secret-1234";
const { app, deps, SUBMIT_LIMIT } = await import("../app.js");
const { prisma, syncProblems } = await import("../db.js");
const { problems } = await import("../problems.js");

const run = randomUUID().slice(0, 8);
const password = "correct-horse-battery";
let server, base, a, b;

deps.judge = async () => ({ status: "accepted", passed: 1, total: 1, results: [{ passed: true }] });
deps.reviewCode = async () => ({ verdict: "Hire", mistakeTags: [] });

async function call(method, path, { body, cookie, raw } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: raw ?? (body ? JSON.stringify(body) : undefined),
  });
  return { res, status: res.status, json: await res.json().catch(() => null), cookie: res.headers.get("set-cookie")?.split(";")[0] };
}

before(async () => {
  await syncProblems(problems);
  server = app.listen(0);
  base = `http://localhost:${server.address().port}`;
  a = await call("POST", "/auth/signup", { body: { email: `hard-a-${run}@test.invalid`, password } });
  b = await call("POST", "/auth/signup", { body: { email: `hard-b-${run}@test.invalid`, password } });
});

after(async () => {
  await prisma.submission.deleteMany({ where: { user: { email: { endsWith: `-${run}@test.invalid` } } } });
  await prisma.user.deleteMany({ where: { email: { endsWith: `-${run}@test.invalid` } } });
  await prisma.$disconnect();
  server.close();
});

test("helmet security headers are set", async () => {
  const { res } = await call("GET", "/health");
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.ok(res.headers.get("content-security-policy"));
  assert.equal(res.headers.get("x-powered-by"), null);
});

test("oversized and malformed bodies get JSON errors", async () => {
  const big = await call("POST", "/run", { raw: JSON.stringify({ code: "x".repeat(70_000) }) });
  assert.equal(big.status, 413);
  assert.equal(big.json.error, "request body too large");
  const bad = await call("POST", "/run", { raw: "{not json" });
  assert.equal(bad.status, 400);
  const empty = await call("POST", "/submit", { cookie: a.cookie });
  assert.equal(empty.status, 404); // no problemId, but no crash
});

test("/submit is rate limited per user, not globally", async () => {
  const c = await call("POST", "/auth/signup", { body: { email: `hard-c-${run}@test.invalid`, password } });
  const submit = (who) => call("POST", "/submit", { cookie: who.cookie, body: { problemId: "two-sum", code: `rl-${run}` } });
  for (let i = 0; i < SUBMIT_LIMIT; i++) assert.equal((await submit(c)).status, 200);
  assert.equal((await submit(c)).status, 429);
  assert.equal((await submit(b)).status, 200);
});
