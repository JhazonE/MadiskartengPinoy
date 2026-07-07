"use client";
import { createContext, useContext, useEffect, useState } from "react";

export interface Session {
  token: string;
  userId: string;
  role: "WORKER" | "ADMIN";
}

interface AuthValue {
  session: Session | null;
  login: (s: Session) => void;
  logout: () => void;
}

const KEY = "mp.session";
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    const raw = typeof window !== "undefined" ? localStorage.getItem(KEY) : null;
    if (raw) setSession(JSON.parse(raw));
  }, []);

  const login = (s: Session) => {
    localStorage.setItem(KEY, JSON.stringify(s));
    setSession(s);
  };
  const logout = () => {
    localStorage.removeItem(KEY);
    setSession(null);
  };

  return <AuthContext.Provider value={{ session, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
