"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, getStoredToken, setStoredToken, UserSummary } from "@/lib/api";

interface AuthContextValue {
  user: UserSummary | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserSummary>;
  register: (payload: Record<string, unknown>) => Promise<UserSummary>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  openAuthModal: boolean;
  setOpenAuthModal: (v: boolean) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [openAuthModal, setOpenAuthModal] = useState(false);

  const refreshUser = useCallback(async () => {
    const saved = getStoredToken();
    if (!saved) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }
    try {
      const me = await apiFetch<UserSummary>("/auth/me", { token: saved });
      setUser(me);
      setToken(saved);
    } catch {
      setStoredToken(null);
      setUser(null);
      setToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiFetch<{ access_token: string; user: UserSummary }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
      token: null,
    });
    setStoredToken(res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    setOpenAuthModal(false);
    return res.user;
  }, []);

  const register = useCallback(async (payload: Record<string, unknown>) => {
    const res = await apiFetch<{ access_token: string; user: UserSummary }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
      token: null,
    });
    setStoredToken(res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    setOpenAuthModal(false);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        refreshUser,
        openAuthModal,
        setOpenAuthModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
