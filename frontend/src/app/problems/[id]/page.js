import { Suspense } from "react";
import ProblemView from "./ProblemView";

export default function ProblemPage({ params }) {
  return (
    <Suspense fallback={<main className="flex-1 bg-zinc-950 p-6 text-zinc-400">Loading problem...</main>}>
      <ProblemLoader params={params} />
    </Suspense>
  );
}

async function ProblemLoader({ params }) {
  const { id } = await params;
  return <ProblemView id={id} />;
}
