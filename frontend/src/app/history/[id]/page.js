import { Suspense } from "react";
import SubmissionView from "./SubmissionView";

export default function SubmissionPage({ params }) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-zinc-950 p-6 text-zinc-400">Loading...</main>}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }) {
  const { id } = await params;
  return <SubmissionView id={id} />;
}
