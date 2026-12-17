"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";

export default function Header() {
  const { user, logout } = useAuth();
  const router = useRouter();

  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-zinc-800 bg-zinc-950 px-6 text-sm text-zinc-100">
      <div className="flex items-center gap-6">
        <Link href="/" className="font-semibold">CodeAndWeep</Link>
        {user && <Link href="/history" className="text-zinc-400 hover:text-zinc-100">History</Link>}
        {user && <Link href="/profile" className="text-zinc-400 hover:text-zinc-100">Profile</Link>}
      </div>
      <div className="flex items-center gap-4">
        {user === undefined ? null : user ? (
          <>
            <span className="text-zinc-400">{user.email}</span>
            <button
              onClick={async () => {
                await logout();
                router.push("/");
              }}
              className="rounded border border-zinc-700 px-3 py-1 hover:bg-zinc-900"
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <Link href="/login" className="text-zinc-400 hover:text-zinc-100">Log in</Link>
            <Link href="/signup" className="rounded bg-emerald-600 px-3 py-1 font-medium hover:bg-emerald-500">Sign up</Link>
          </>
        )}
      </div>
    </header>
  );
}
