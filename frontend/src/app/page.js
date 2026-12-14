"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DifficultyBadge from "../components/DifficultyBadge";

const API = "http://localhost:4000";

export default function Home() {
  const [problems, setProblems] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API}/problems`)
      .then((r) => r.json())
      .then(setProblems)
      .catch(() => setError("Could not reach the backend. Is it running on port 4000?"));
  }, []);

  return (
    <main className="min-h-screen bg-zinc-950 p-6 text-zinc-100">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-baseline justify-between">
          <h1 className="text-2xl font-semibold">CodeAndWeep</h1>
          <Link href="/history" className="text-sm text-zinc-400 hover:text-zinc-100">History</Link>
        </div>
        <p className="mt-2 text-zinc-400">Pick a problem. Write Python. Get reviewed like it&apos;s a real interview.</p>

        {error && <p className="mt-6 text-red-400">{error}</p>}
        {!problems && !error && <p className="mt-6 text-zinc-400">Loading problems...</p>}

        <ul className="mt-6 divide-y divide-zinc-800 rounded border border-zinc-800">
          {problems?.map((p) => (
            <li key={p.id}>
              <Link href={`/problems/${p.id}`} className="flex items-center justify-between p-4 hover:bg-zinc-900">
                <span>{p.title}</span>
                <DifficultyBadge difficulty={p.difficulty} />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
