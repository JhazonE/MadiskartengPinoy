"use client";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

export function NavBar() {
  const { session, logout } = useAuth();
  return (
    <header className="border-b border-gray-200 bg-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-bold text-brand">Madiskarteng Pinoy</Link>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/" className="text-gray-600 hover:text-gray-900">Browse workers</Link>
          {!session && <>
            <Link href="/login" className="text-gray-600 hover:text-gray-900">Login</Link>
            <Link href="/register" className="rounded-md bg-accent px-3 py-1.5 font-semibold text-white hover:bg-amber-700">Register</Link>
          </>}
          {session?.role === "WORKER" && <Link href="/dashboard" className="text-gray-600 hover:text-gray-900">Dashboard</Link>}
          {session?.role === "ADMIN" && <Link href="/admin" className="text-gray-600 hover:text-gray-900">Admin</Link>}
          {session && <button onClick={logout} className="text-gray-600 hover:text-gray-900">Logout</button>}
        </div>
      </nav>
    </header>
  );
}
