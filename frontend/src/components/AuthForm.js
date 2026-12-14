"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "../lib/api";
import { useAuth } from "./AuthProvider";

// Only allow same-site relative paths as a post-login destination.
function safeNext(next) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export default function AuthForm({ mode }) {
  const signup = mode === "signup";
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    if (signup && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setBusy(true);
    try {
      const r = await apiFetch(`/auth/${mode}`, { method: "POST", body: JSON.stringify({ email, password }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error ?? "Something went wrong.");
      setUser(data);
      router.replace(next);
    } catch (err) {
      setError(err instanceof TypeError ? "Could not reach the backend. Is it running on port 4000?" : err.message);
    } finally {
      setBusy(false);
    }
  }

  const other = signup ? "/login" : "/signup";
  const otherHref = next === "/" ? other : `${other}?next=${encodeURIComponent(next)}`;

  return (
    <main className="flex flex-1 items-start justify-center bg-zinc-950 p-6 text-zinc-100">
      <form onSubmit={onSubmit} className="mt-12 w-full max-w-sm">
        <h1 className="text-2xl font-semibold">{signup ? "Create an account" : "Log in"}</h1>
        <label className="mt-6 block text-sm text-zinc-400">
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded border border-zinc-700 bg-zinc-900 px-3 py-2 text-zinc-100"
          />
        </label>
        <label className="mt-4 block text-sm text-zinc-400">
          Password{signup && " (at least 8 characters)"}
          <input
            type="password"
            required
            minLength={signup ? 8 : undefined}
            autoComplete={signup ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded border border-zinc-700 bg-zinc-900 px-3 py-2 text-zinc-100"
          />
        </label>
        {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
        <button
          disabled={busy}
          className="mt-6 w-full rounded bg-emerald-600 px-4 py-2 font-medium hover:bg-emerald-500 disabled:opacity-50"
        >
          {busy ? "Please wait..." : signup ? "Sign up" : "Log in"}
        </button>
        <p className="mt-4 text-sm text-zinc-400">
          {signup ? "Already have an account? " : "No account yet? "}
          <Link href={otherHref} className="text-zinc-100 underline">{signup ? "Log in" : "Sign up"}</Link>
        </p>
      </form>
    </main>
  );
}
