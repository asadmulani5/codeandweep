const STYLES = {
  Easy: "bg-emerald-950 text-emerald-400",
  Medium: "bg-amber-950 text-amber-400",
};

export default function DifficultyBadge({ difficulty }) {
  return (
    <span className={`rounded px-2 py-0.5 text-xs font-medium ${STYLES[difficulty] ?? "bg-zinc-800 text-zinc-300"}`}>
      {difficulty}
    </span>
  );
}
