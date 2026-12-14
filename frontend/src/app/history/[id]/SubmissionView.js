"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ResultPanel, ReviewPanel } from "../../../components/Panels";

const API = "http://localhost:4000";

export default function SubmissionView({ id }) {
  const [sub, setSub] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API}/submissions/${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setSub)
      .catch(() => setError("Could not load this submission."));
  }, [id]);

  return (
    <main className="min-h-screen bg-zinc-950 p-6 text-zinc-100">
      <div className="mx-auto max-w-3xl">
        <Link href="/history" className="text-sm text-zinc-400 hover:text-zinc-100">← History</Link>
        {error && <p className="mt-6 text-red-400">{error}</p>}
        {!sub && !error && <p className="mt-6 text-zinc-400">Loading...</p>}
        {sub && (
          <>
            <h1 className="mt-2 text-2xl font-semibold">{sub.problemTitle}</h1>
            <p className="text-sm text-zinc-500">{new Date(sub.createdAt).toLocaleString()}</p>
            <pre className="mt-4 overflow-x-auto rounded border border-zinc-800 bg-zinc-900 p-4 text-sm">{sub.code}</pre>
            <ResultPanel result={sub.results ?? { status: sub.status }} />
            {sub.review && <ReviewPanel review={sub.review} />}
          </>
        )}
      </div>
    </main>
  );
}
