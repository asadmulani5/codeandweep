"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DifficultyBadge from "../../../components/DifficultyBadge";
import Editor from "@monaco-editor/react";
import { apiFetch } from "../../../lib/api";
import { useAuth } from "../../../components/AuthProvider";
import { ResultPanel, ReviewPanel } from "../../../components/Panels";

export default function ProblemView({ id }) {
  const [problem, setProblem] = useState(null);
  const [code, setCode] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    apiFetch(`/problems/${id}`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error ?? "problem not found");
        setProblem(data);
        setCode(data.starterCode);
      })
      .catch((err) =>
        setError(
          err instanceof TypeError
            ? "Could not reach the backend. Is it running on port 4000?"
            : `Could not load problem: ${err.message}`
        )
      );
  }, [id]);

  async function handleSubmit() {
    setLoading(true);
    setResult(null);
    setError("");
    try {
      const r = await apiFetch("/submit", {
        method: "POST",
        body: JSON.stringify({ problemId: id, code }),
      });
      if (r.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/problems/${id}`)}`);
        return;
      }
      setResult(await r.json());
    } catch {
      setError("Submission failed. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-0 flex-1 bg-zinc-950 text-zinc-100">
      <section className="w-2/5 overflow-y-auto border-r border-zinc-800 p-6">
        <Link href="/" className="text-sm text-zinc-400 hover:text-zinc-200">
          ← All problems
        </Link>

        {problem ? (
          <>
            <div className="mt-4 flex items-center gap-3">
              <h1 className="text-xl font-medium">{problem.title}</h1>
              <DifficultyBadge difficulty={problem.difficulty} />
            </div>
            <p className="mt-3 text-zinc-300">{problem.description}</p>
            <h3 className="mt-6 font-medium">Examples</h3>
            {problem.examples.map((ex, i) => (
              <pre key={i} className="mt-2 rounded bg-zinc-900 p-3 text-sm">
                {`Input: ${JSON.stringify(ex.input)}\nOutput: ${JSON.stringify(ex.expected)}`}
              </pre>
            ))}
          </>
        ) : (
          !error && <p className="mt-6 text-zinc-400">Loading problem...</p>
        )}

        {error && <p className="mt-6 text-red-400">{error}</p>}
        {result && <ResultPanel result={result} />}
        {result?.review && <ReviewPanel review={result.review} />}
      </section>

      <section className="flex w-3/5 flex-col">
        <div className="flex-1">
          <Editor
            height="100%"
            defaultLanguage="python"
            theme="vs-dark"
            value={code}
            onChange={(value) => setCode(value ?? "")}
            options={{ fontSize: 14, minimap: { enabled: false } }}
          />
        </div>
        <div className="flex justify-end border-t border-zinc-800 p-3">
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="rounded bg-emerald-600 px-5 py-2 font-medium hover:bg-emerald-500 disabled:opacity-50"
          >
            {loading ? "Running tests and reviewing..." : user === null ? "Log in to submit" : "Submit"}
          </button>
        </div>
      </section>
    </main>
  );
}
