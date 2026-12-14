"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "../../lib/api";
import RequireLogin from "../../components/RequireLogin";

export default function HistoryPage() {
  return (
    <RequireLogin>
      <History />
    </RequireLogin>
  );
}

function History() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/submissions")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setRows)
      .catch(() => setError("Could not load history. Is the backend running with the database up?"));
  }, []);

  return (
    <main className="flex-1 bg-zinc-950 p-6 text-zinc-100">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm text-zinc-400 hover:text-zinc-100">← Problems</Link>
        <h1 className="mt-2 text-2xl font-semibold">Submission history</h1>

        {error && <p className="mt-6 text-red-400">{error}</p>}
        {!rows && !error && <p className="mt-6 text-zinc-400">Loading...</p>}
        {rows?.length === 0 && <p className="mt-6 text-zinc-400">No submissions yet.</p>}

        {rows?.length > 0 && (
          <ul className="mt-6 divide-y divide-zinc-800 rounded border border-zinc-800">
            {rows.map((s) => (
              <li key={s.id}>
                <Link href={`/history/${s.id}`} className="flex items-center gap-4 p-4 hover:bg-zinc-900">
                  <span className="flex-1">{s.problemTitle}</span>
                  <span className={s.status === "accepted" ? "text-emerald-400" : "text-red-400"}>
                    {s.status.replace("_", " ")}
                    {s.total != null && ` ${s.passed}/${s.total}`}
                  </span>
                  <span className="w-24 text-sm text-zinc-300">{s.verdict ?? "no review"}</span>
                  <span className="w-40 text-right text-sm text-zinc-500">
                    {new Date(s.createdAt).toLocaleString()}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
