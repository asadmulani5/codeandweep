// Proves per-user isolation through the real /submit route, with the judge and Claude mocked.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

process.env.JWT_SECRET ||= "test-secret-test-secret-test-secret-1234";
const { app, deps } = await import("../app.js");
const { prisma, syncProblems } = await import("../db.js");
const { problems } = await import("../problems.js");

const run = randomUUID().slice(0, 8);
const password = "correct-horse-battery";
const legacyCode = `legacy-${run}`;
let server, base, a, b;

deps.judge = async () => ({ status: "accepted", passed: 1, total: 1, results: [{ passed: true }] });
deps.reviewCode = async () => ({ verdict: "Hire", summary: "mock", mistakeTags: [] });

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
  a = await call("POST", "/auth/signup", { body: { email: `iso-a-${run}@test.invalid`, password } });
  b = await call("POST", "/auth/signup", { body: { email: `iso-b-${run}@test.invalid`, password } });
});

after(async () => {
  await prisma.submission.deleteMany({ where: { user: { email: { endsWith: `-${run}@test.invalid` } } } });
  await prisma.submission.deleteMany({ where: { code: legacyCode } });
  await prisma.user.deleteMany({ where: { email: { endsWith: `-${run}@test.invalid` } } });
  await prisma.$disconnect();
  server.close();
});

test("unauthenticated /submit and history routes are rejected and save nothing", async () => {
  assert.equal((await call("POST", "/submit", { body: { problemId: "two-sum", code: `unauth-${run}` } })).status, 401);
  assert.equal((await call("GET", "/submissions")).status, 401);
  assert.equal((await call("GET", "/submissions/1")).status, 401);
  assert.equal(await prisma.submission.count({ where: { code: `unauth-${run}` } }), 0);
});

test("two users cannot see each other's submissions", async () => {
  const subA = await call("POST", "/submit", { cookie: a.cookie, body: { problemId: "two-sum", code: `a-${run}` } });
  const subB = await call("POST", "/submit", { cookie: b.cookie, body: { problemId: "two-sum", code: `b-${run}` } });
  assert.equal(subA.status, 200);
  assert.equal(subB.status, 200);

  const listA = (await call("GET", "/submissions", { cookie: a.cookie })).json;
  const listB = (await call("GET", "/submissions", { cookie: b.cookie })).json;
  assert.deepEqual(listA.map((s) => s.id), [subA.json.id]);
  assert.deepEqual(listB.map((s) => s.id), [subB.json.id]);

  assert.equal((await call("GET", `/submissions/${subA.json.id}`, { cookie: b.cookie })).status, 404);
  assert.equal((await call("GET", `/submissions/${subB.json.id}`, { cookie: a.cookie })).status, 404);
  assert.equal((await call("GET", `/submissions/${subA.json.id}`, { cookie: a.cookie })).status, 200);
});

test("a userId in the request body is ignored", async () => {
  const ub = await prisma.user.findUnique({ where: { email: `iso-b-${run}@test.invalid` } });
  const r = await call("POST", "/submit", { cookie: a.cookie, body: { problemId: "two-sum", code: `forged-${run}`, userId: ub.id } });
  const row = await prisma.submission.findUnique({ where: { id: r.json.id } });
  assert.notEqual(row.userId, ub.id);
});

test("ownerless legacy submissions are never returned", async () => {
  const legacy = await prisma.submission.create({
    data: { userId: null, problemId: "two-sum", code: legacyCode, status: "accepted", passed: 1, total: 1 },
  });
  for (const who of [a, b]) {
    const list = (await call("GET", "/submissions", { cookie: who.cookie })).json;
    assert.ok(!list.some((s) => s.id === legacy.id));
    assert.equal((await call("GET", `/submissions/${legacy.id}`, { cookie: who.cookie })).status, 404);
  }
});
