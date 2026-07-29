"use client";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

const linkClass = "text-slate transition hover:text-ink";

export function NavBar() {
  const { session, logout } = useAuth();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/85 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link
          href="/"
          className="font-display text-base font-extrabold tracking-tight whitespace-nowrap text-ink sm:text-lg"
        >
          Madiskarteng Pinoy
        </Link>
        <div className="flex items-center gap-4 text-sm sm:gap-5">
          <Link href="/" className={`${linkClass} hidden sm:inline`}>Browse</Link>
          {!session && <>
            <Link href="/login" className={`${linkClass} whitespace-nowrap`}>Log in</Link>
            <Link
              href="/register"
              aria-label="Join as a worker"
              className="whitespace-nowrap rounded-md bg-sun px-3 py-1.5 font-semibold text-ink transition hover:bg-sun-dark sm:px-3.5"
            >
              Join<span className="hidden sm:inline"> as a worker</span>
            </Link>
          </>}
          {session?.role === "WORKER" && <Link href="/dashboard" className={linkClass}>Dashboard</Link>}
          {session?.role === "ADMIN" && <Link href="/admin" className={linkClass}>Admin</Link>}
          {session && <button onClick={logout} className={linkClass}>Log out</button>}
        </div>
      </nav>
    </header>
  );
}
