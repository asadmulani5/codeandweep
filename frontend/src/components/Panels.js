export function ResultPanel({ result }) {
  if (result.error) {
    return <p className="mt-6 text-red-400">{result.error}</p>;
  }

  const accepted = result.status === "accepted";

  return (
    <div className="mt-6 rounded border border-zinc-800 p-4">
      <p className={`text-lg font-semibold ${accepted ? "text-emerald-400" : "text-red-400"}`}>
        {result.status.replace("_", " ")}
        {result.total !== undefined && ` · ${result.passed}/${result.total} tests passed`}
      </p>
      {result.results?.map((r, i) => (
        <p key={i} className="mt-1 text-sm">
          {r.passed ? "✅" : "❌"} Test {i + 1}: {r.error ?? r.output}
        </p>
      ))}
      {result.stderr && (
        <pre className="mt-3 whitespace-pre-wrap text-sm text-red-300">{result.stderr}</pre>
      )}
    </div>
  );
}

export function ReviewPanel({ review }) {
  const positive = review.verdict?.includes("Hire") && !review.verdict.includes("No Hire");

  return (
    <div className="mt-6 rounded border border-zinc-800 p-4">
      <p className="text-sm uppercase tracking-wide text-zinc-400">Interviewer feedback</p>
      <p className={`mt-1 text-xl font-semibold ${positive ? "text-emerald-400" : "text-amber-400"}`}>
        {review.verdict}
      </p>
      <p className="mt-2 text-zinc-300">{review.summary}</p>

      <div className="mt-3 flex gap-6 text-sm text-zinc-400">
        <span>Time: <span className="text-zinc-100">{review.timeComplexity}</span></span>
        <span>Space: <span className="text-zinc-100">{review.spaceComplexity}</span></span>
      </div>

      <ReviewList title="Strengths" items={review.strengths} />
      <ReviewList title="Issues" items={review.issues} />

      {review.followUp && (
        <div className="mt-4 rounded bg-zinc-900 p-3 text-sm">
          <span className="font-medium">Follow-up question: </span>
          {review.followUp}
        </div>
      )}
    </div>
  );
}

export function ReviewList({ title, items }) {
  if (!items?.length) return null;

  return (
    <div className="mt-4">
      <h4 className="font-medium">{title}</h4>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-zinc-300">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}