import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { rateLimit } from "express-rate-limit";
import { prisma } from "./db.js";

const COOKIE = "token";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// bcrypt ignores everything past 72 bytes, so cap the password there.
const MAX_PASSWORD_BYTES = 72;
// Compared against when the email is unknown, so login takes about the same time either way.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) {
    throw new Error("JWT_SECRET must be set in backend/.env and be at least 32 characters");
  }
  return s;
}

export function assertAuthConfig() {
  secret();
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: MAX_AGE_MS,
    path: "/",
  };
}

function setSession(res, user) {
  const token = jwt.sign({ sub: String(user.id) }, secret(), { expiresIn: "7d" });
  res.cookie(COOKIE, token, cookieOptions());
}

// Sets req.user = { id } when the cookie holds a valid token. Never rejects.
export function loadUser(req, res, next) {
  const token = req.cookies?.[COOKIE];
  if (token) {
    try {
      const payload = jwt.verify(token, secret());
      req.user = { id: Number(payload.sub) };
    } catch {
      // expired or tampered: treat as logged out
    }
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "login required" });
  next();
}

function validateCredentials(body) {
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!EMAIL_RE.test(email) || email.length > 254) return { error: "enter a valid email address" };
  if (password.length < 8) return { error: "password must be at least 8 characters" };
  if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) {
    return { error: `password must be at most ${MAX_PASSWORD_BYTES} bytes` };
  }
  return { email, password };
}

const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "too many attempts, try again in a few minutes" },
});

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "too many requests, slow down" },
});

export const authRouter = Router();
authRouter.use(generalLimiter);

authRouter.post("/signup", strictLimiter, async (req, res) => {
  const v = validateCredentials(req.body);
  if (v.error) return res.status(400).json({ error: v.error });

  const passwordHash = await bcrypt.hash(v.password, 10);
  try {
    const user = await prisma.user.create({ data: { email: v.email, passwordHash } });
    setSession(res, user);
    res.status(201).json({ id: user.id, email: user.email });
  } catch (err) {
    if (err.code === "P2002") return res.status(409).json({ error: "that email is already registered" });
    console.error("Signup failed:", err.message);
    res.status(500).json({ error: "signup failed" });
  }
});

authRouter.post("/login", strictLimiter, async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!email || !password) return res.status(400).json({ error: "email and password are required" });

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) return res.status(401).json({ error: "wrong email or password" });

  setSession(res, user);
  res.json({ id: user.id, email: user.email });
});

authRouter.post("/logout", (req, res) => {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(COOKIE, opts);
  res.json({ ok: true });
});

authRouter.get("/me", async (req, res) => {
  if (!req.user) return res.status(401).json({ error: "not logged in" });
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(401).json({ error: "not logged in" });
  res.json({ id: user.id, email: user.email });
});
