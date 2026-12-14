"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";

// Renders children only for logged-in users; sends everyone else to /login and back.
export default function RequireLogin({ children }) {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (user === null) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [user, router, pathname]);

  if (!user) return <main className="flex-1 bg-zinc-950 p-6 text-zinc-400">Loading...</main>;
  return children;
}
