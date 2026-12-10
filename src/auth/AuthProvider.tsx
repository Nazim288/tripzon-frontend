import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export type AuthRole = "ADMIN" | "USER" | string;

export type AuthUser = {
  personId?: number;
  email?: string;
  roles: AuthRole[];
  rawClaims: Record<string, unknown>;
};

type AuthContextType = {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  setToken: (token: string | null) => void;
  hasRole: (role: AuthRole) => boolean;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function parseJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const rawToken = token.startsWith("Bearer ") ? token.slice(7) : token;
    const payload = rawToken.split(".")[1];
    if (!payload) return null;

    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((char) => `%${`00${char.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join("")
    );

    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function normalizeRole(value: unknown): string | null {
  if (typeof value === "string") {
    return value.replace(/^ROLE_/, "").toUpperCase();
  }

  if (value && typeof value === "object") {
    const roleObject = value as Record<string, unknown>;
    return normalizeRole(
      roleObject.name ?? roleObject.role ?? roleObject.authority ?? roleObject.value
    );
  }

  return null;
}

function extractRoles(claims: Record<string, unknown> | null): AuthRole[] {
  if (!claims) return [];

  const candidates = [
    claims.roles,
    claims.role,
    claims.authorities,
    claims.authority,
    claims.scope,
    claims.scopes,
  ];

  const roles = new Set<string>();

  for (const candidate of candidates) {
    if (!candidate) continue;

    if (Array.isArray(candidate)) {
      candidate.forEach((item) => {
        const role = normalizeRole(item);
        if (role) roles.add(role);
      });
      continue;
    }

    if (typeof candidate === "string") {
      candidate.split(/[ ,]+/).forEach((item) => {
        const role = normalizeRole(item);
        if (role) roles.add(role);
      });
      continue;
    }

    const role = normalizeRole(candidate);
    if (role) roles.add(role);
  }

  return Array.from(roles);
}

function buildAuthUser(token: string | null): AuthUser | null {
  if (!token) return null;

  const claims = parseJwtPayload(token);
  if (!claims) {
    return {
      roles: [],
      rawClaims: {},
    };
  }

  return {
    personId: typeof claims.sub === "string" && /^person:[1-9][0-9]*$/.test(claims.sub) ? Number(claims.sub.slice(7)) : undefined,
    email: String(claims.email ?? "") || undefined,
    roles: extractRoles(claims),
    rawClaims: claims,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setTokenState] = useState<string | null>(() =>
    (() => {
      const saved = localStorage.getItem("accessToken");
      if (!saved) return null;
      const claims = parseJwtPayload(saved);
      if (!claims || typeof claims.sub !== "string" || !/^person:[1-9][0-9]*$/.test(claims.sub) || typeof claims.exp !== "number" || claims.exp * 1000 <= Date.now()) {
        localStorage.removeItem("accessToken");
        return null;
      }
      return saved;
    })()
  );

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === "accessToken") setTokenState(event.newValue);
    }

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function setToken(nextToken: string | null) {
    if (nextToken) localStorage.setItem("accessToken", nextToken);
    else localStorage.removeItem("accessToken");
    setTokenState(nextToken);
  }

  function logout() {
    setToken(null);
  }

  const user = useMemo(() => buildAuthUser(token), [token]);

  function hasRole(role: AuthRole) {
    const targetRole = normalizeRole(role);
    if (!targetRole) return false;
    return user?.roles.some((userRole) => normalizeRole(userRole) === targetRole) ?? false;
  }

  const value: AuthContextType = {
    token,
    user,
    isAuthenticated: Boolean(token),
    isAdmin: hasRole("ADMIN"),
    setToken,
    hasRole,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
