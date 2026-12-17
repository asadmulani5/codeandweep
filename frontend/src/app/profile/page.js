"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "../../lib/api";
import RequireLogin from "../../components/RequireLogin";

// How each tag reads in a sentence: "You <phrase> in 4 of your last 6 submissions".
const PHRASES = {
  "edge-cases": "missed edge cases",
  "time-complexity": "wrote a slower solution than needed",
  "space-complexity": "used more memory than needed",
  "off-by-one": "made off-by-one errors",
  "wrong-data-structure": "picked a weaker data structure than the problem called for",
  "input-validation": "skipped input validation",
  "naming-readability": "had naming or readability problems",
  "missing-early-return": "missed an early return",
  "incorrect-logic": "had incorrect logic",
};

const TREND_STYLE = {
  improving: "text-emerald-400",
  "getting worse": "text-red-400",
  steady: "text-zinc-400",
  "not enough data": "text-zinc-500",
};

export default function ProfilePage() {
  return (
    <RequireLogin>
      <Profile />
    </RequireLogin>
  );
}

function Profile() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [coaching, setCoaching] = useState(undefined); // undefined = loading

  useEffect(() => {
    apiFetch("/profile/weaknesses")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setError("Could not load your profile. Is the backend running with the database up?"));
    apiFetch("/profile/coaching")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setCoaching)
      .catch(() => setCoaching(null));
  }, []);

  const max = data ? Math.max(1, ...data.tags.map((t) => t.count)) : 1;
  const n = data?.submissionsAnalyzed ?? 0;

  return (
    <main className="flex-1 bg-zinc-950 p-6 text-zinc-100">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm text-zinc-400 hover:text-zinc-100">← Problems</Link>
        <h1 className="mt-2 text-2xl font-semibold">Your weak spots</h1>

        {error && <p className="mt-6 text-red-400">{error}</p>}
        {!data && !error && <p className="mt-6 text-zinc-400">Loading...</p>}

        {data && n === 0 && (
          <p className="mt-6 text-zinc-400">
            Nothing to show yet. Submit a solution and it will start showing up here.
          </p>
        )}

        {data && n > 0 && (
          <>
            <p className="mt-1 text-sm text-zinc-400">
              Based on your last {n} reviewed submission{n === 1 ? "" : "s"}.
            </p>

            {data.tags.length === 0 ? (
              <p className="mt-6 text-emerald-400">No repeat mistakes flagged in these submissions.</p>
            ) : (
              <>
                {coaching !== null && (
                  <section className="mt-6 rounded border border-zinc-800 bg-zinc-900 p-4">
                    <h2 className="text-sm font-medium text-zinc-300">Coach&apos;s note</h2>
                    <p className="mt-2 text-zinc-200">
                      {coaching === undefined ? "Writing your summary..." : coaching.text ?? "No summary available right now."}
                    </p>
                  </section>
                )}

                <section className="mt-6 space-y-4">
                  {data.tags.map((t) => (
                    <div key={t.tag}>
                      <div className="flex items-baseline justify-between text-sm">
                        <span className="font-medium">{t.tag}</span>
                        <span className="text-zinc-400">{t.count} of {n}</span>
                      </div>
                      <div className="mt-1 h-2 rounded bg-zinc-800">
                        <div className="h-2 rounded bg-amber-500" style={{ width: `${(t.count / max) * 100}%` }} />
                      </div>
                      <p className="mt-1 text-sm text-zinc-300">
                        You {PHRASES[t.tag] ?? t.tag} in {t.count} of your last {n === 1 ? "submission" : `${n} submissions`}.
                      </p>
                      <p className="text-xs text-zinc-500">
                        <span className={TREND_STYLE[t.trend]}>{t.trend}</span>
                        {" · "}most often on{" "}
                        <Link href={`/problems/${t.worstProblem.id}`} className="underline hover:text-zinc-300">
                          {t.worstProblem.title}
                        </Link>{" "}
                        ({t.worstProblem.count}×)
                      </p>
                    </div>
                  ))}
                </section>
              </>
            )}

            {data.practiceNext && (
              <section className="mt-8 rounded border border-emerald-800 bg-emerald-950/30 p-4">
                <h2 className="text-sm font-medium text-emerald-300">Practice next</h2>
                <Link href={`/problems/${data.practiceNext.id}`} className="mt-1 block text-lg font-medium hover:underline">
                  {data.practiceNext.title}
                </Link>
                <p className="text-sm text-zinc-400">
                  {data.practiceNext.difficulty}
                  {data.practiceNext.tag
                    ? ` · good practice for ${data.practiceNext.tag}, your most common mistake`
                    : " · a problem you haven't solved yet"}
                </p>
              </section>
            )}
            {!data.practiceNext && (
              <p className="mt-8 text-zinc-400">You&apos;ve solved every problem so far. More are coming.</p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
