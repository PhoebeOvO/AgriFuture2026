"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import type { UserRole } from "~~/utils/auth/roles";

export type AuthUser = {
  id: string;
  email: string;
  role: UserRole;
  username: string;
  avatarUrl?: string | null;
};

type AuthUserContextValue = {
  user: AuthUser | null | undefined;
  refresh: () => void;
  updateUser: (patch: Partial<AuthUser>) => void;
};

const AuthUserContext = createContext<AuthUserContextValue | null>(null);

export function AuthUserProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null | undefined>(undefined);

  const refresh = useCallback(() => {
    fetch(`/api/auth/me?_=${Date.now()}`, {
      credentials: "same-origin",
      cache: "no-store",
    })
      .then(r => r.json())
      .then((d: { user?: AuthUser | null }) => setUser(d?.user ?? null))
      .catch(() => setUser(null));
  }, []);

  const updateUser = useCallback((patch: Partial<AuthUser>) => {
    setUser(prev => (prev ? { ...prev, ...patch } : prev));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh, pathname]);

  const value = useMemo(
    () => ({ user, refresh, updateUser }),
    [user, refresh, updateUser],
  );

  return <AuthUserContext.Provider value={value}>{children}</AuthUserContext.Provider>;
}

export function useAuthUser(): AuthUserContextValue {
  const ctx = useContext(AuthUserContext);
  if (!ctx) {
    throw new Error("useAuthUser must be used within AuthUserProvider");
  }
  return ctx;
}
