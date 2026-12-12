import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";

import { authApi } from "../api";
import {
  getStoredUser,
  getToken,
  setSession,
  clearSession
} from "../api/client";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(getStoredUser);
  const [loading, setLoading] = useState(Boolean(getToken()));

  // A token sitting in localStorage proves nothing. Ask the server.
  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    authApi
      .me()
      .then((data) => {
        if (cancelled) return;
        setUser(data.user);
        setSession(null, data.user);
      })
      .catch(() => {
        if (cancelled) return;
        clearSession();
        setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email, password, role) => {
    const data = await authApi.login(email, password, role);
    setSession(data.token, data.user);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(
    (email, password) => authApi.register(email, password),
    []
  );

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  /** Called after the student saves their profile for the first time. */
  const refresh = useCallback(async () => {
    const data = await authApi.me();
    setUser(data.user);
    setSession(null, data.user);
    return data.user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAdmin: user?.role === "ADMIN",
      isStudent: user?.role === "STUDENT",
      login,
      register,
      logout,
      refresh
    }),
    [user, loading, login, register, logout, refresh]
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
};
