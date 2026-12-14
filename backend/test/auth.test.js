// Run with: npm test   (needs Postgres up and DATABASE_URL set, e.g. via backend/.env)
// Starts the app on a random free port for the duration of the test, then closes it.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

process.env.JWT_SECRET ||= "test-secret-test-secret-test-secret-1234";
const { app } = await import("../app.js");
const { prisma, syncProblems } = await import("../db.js");
const { problems } = await import("../problems.js");

const run = randomUUID().slice(0, 8);
const emailA = `a-${run}@test.invalid`;
const emailB = `b-${run}@test.invalid`;
const password = "correct-horse-battery";

let server, base;

before(async () => {
  await syncProblems(problems);
  server = app.listen(0);
  base = `http://localhost:${server.address().port}`;
});

after(async () => {
  await prisma.submission.deleteMany({ where: { user: { email: { endsWith: `-${run}@test.invalid` } } } });
  await prisma.submission.deleteMany({ where: { code: `legacy-${run}` } });
  await prisma.user.deleteMany({ where: { email: { endsWith: `-${run}@test.invalid` } } });
  await prisma.$disconnect();
  server.close();
});

async function call(method, path, { body, cookie } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get("set-cookie");
  return { res, status: res.status, json: await res.json(), cookie: setCookie?.split(";")[0], setCookie };
}

test("input validation", async () => {
  assert.equal((await call("POST", "/auth/signup", { body: { email: "nope", password } })).status, 400);
  assert.equal((await call("POST", "/auth/signup", { body: { email: emailA, password: "short" } })).status, 400);
  assert.equal((await call("POST", "/auth/signup", { body: {} })).status, 400);
});

let a, b;
test("signup sets an httpOnly lax cookie and rejects duplicates", async () => {
  a = await call("POST", "/auth/signup", { body: { email: emailA, password } });
  assert.equal(a.status, 201);
  assert.match(a.setCookie, /HttpOnly/i);
  assert.match(a.setCookie, /SameSite=Lax/i);
  b = await call("POST", "/auth/signup", { body: { email: emailB, password } });
  assert.equal(b.status, 201);
  assert.equal((await call("POST", "/auth/signup", { body: { email: emailA, password } })).status, 409);
});

test("passwords are stored hashed", async () => {
  const u = await prisma.user.findUnique({ where: { email: emailA } });
  assert.notEqual(u.passwordHash, password);
  assert.match(u.passwordHash, /^\$2[aby]\$/);
});

test("login works and bad credentials are rejected", async () => {
  assert.equal((await call("POST", "/auth/login", { body: { email: emailA, password } })).status, 200);
  assert.equal((await call("POST", "/auth/login", { body: { email: emailA, password: "wrong-password" } })).status, 401);
  assert.equal((await call("POST", "/auth/login", { body: { email: `x-${run}@test.invalid`, password } })).status, 401);
});

test("/auth/me reflects the session and logout clears it", async () => {
  assert.equal((await call("GET", "/auth/me")).status, 401);
  const me = await call("GET", "/auth/me", { cookie: a.cookie });
  assert.equal(me.json.email, emailA);
  const out = await call("POST", "/auth/logout", { cookie: a.cookie });
  assert.match(out.setCookie, /token=;/);
});

test("a tampered token is treated as logged out", async () => {
  assert.equal((await call("GET", "/auth/me", { cookie: a.cookie.slice(0, -3) + "xxx" })).status, 401);
});

test("protected routes require login; problems stay public", async () => {
  assert.equal((await call("POST", "/submit", { body: { problemId: "two-sum", code: "x" } })).status, 401);
  assert.equal((await call("GET", "/submissions")).status, 401);
  assert.equal((await call("GET", "/submissions/1")).status, 401);
  assert.equal((await call("GET", "/problems")).status, 200);
  assert.equal((await call("GET", "/problems/two-sum")).status, 200);
});

test("users only see their own history; legacy rows are never shown", async () => {
  const mk = (userId, code) =>
    prisma.submission.create({ data: { userId, problemId: "two-sum", code, status: "accepted", passed: 1, total: 1 } });
  const ua = await prisma.user.findUnique({ where: { email: emailA } });
  const ub = await prisma.user.findUnique({ where: { email: emailB } });
  const subA = await mk(ua.id, `a-code-${run}`);
  const subB = await mk(ub.id, `b-code-${run}`);
  const legacy = await mk(null, `legacy-${run}`);

  const listA = (await call("GET", "/submissions", { cookie: a.cookie })).json;
  const listB = (await call("GET", "/submissions", { cookie: b.cookie })).json;
  assert.deepEqual(listA.map((s) => s.id), [subA.id]);
  assert.deepEqual(listB.map((s) => s.id), [subB.id]);

  assert.equal((await call("GET", `/submissions/${subA.id}`, { cookie: a.cookie })).status, 200);
  assert.equal((await call("GET", `/submissions/${subB.id}`, { cookie: a.cookie })).status, 404);
  assert.equal((await call("GET", `/submissions/${subA.id}`, { cookie: b.cookie })).status, 404);
  assert.equal((await call("GET", `/submissions/${legacy.id}`, { cookie: a.cookie })).status, 404);
  assert.equal((await call("GET", `/submissions/${legacy.id}`, { cookie: b.cookie })).status, 404);
});

test("auth routes are rate limited", async () => {
  let last;
  for (let i = 0; i < 12; i++) {
    last = await call("POST", "/auth/login", { body: { email: emailA, password: "wrong-password" } });
  }
  assert.equal(last.status, 429);
});
