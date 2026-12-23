import { createContext, useContext, useEffect, useState } from "react";
import {
  api,
  expireSession,
  getAuthToken,
  onOrgForbidden,
  setAuthToken,
} from "@/api/client";
import { extractApiError } from "@/api/errors";
import type { components } from "@/api/types";
import { createCoalescedRefresh } from "@/lib/coalescedRefresh";
import { useLanguage } from "@/lib/i18n";

type User = components["schemas"]["UserPublic"];

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  /**
   * Loads the user again, with their current org permissions, without
   * touching `isLoading` (that would unmount the app while it loads).
   */
  refreshUser: () => Promise<void>;
}

// A 403 from an org route asks for a refresh at most this often.
const FORBIDDEN_REFRESH_INTERVAL_MS = 30_000;

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refresher] = useState(() =>
    createCoalescedRefresh(
      async () => {
        // Every sign-in and sign-out changes the token: a refresh started
        // in an earlier session drops its answer instead of acting on this one.
        const token = getAuthToken();
        try {
          const { data, response } = await api.GET("/auth/userinfo");
          if (getAuthToken() !== token) return;
          if (data) {
            // An unchanged answer keeps the same object, so a tab focus
            // re-renders nothing.
            setUser((prev) =>
              prev === null || JSON.stringify(prev) === JSON.stringify(data)
                ? prev
                : data,
            );
          } else if (response.status === 403) {
            // Disabled or unapproved since the sign-in: end the session as
            // a 401 does (the client middleware handles the 401 itself).
            await expireSession();
            setUser(null);
          } else if (response.status === 401) {
            setUser(null);
          }
        } catch {
          // Offline: keep the permissions already loaded.
        }
      },
      { minIntervalMs: FORBIDDEN_REFRESH_INTERVAL_MS },
    ),
  );
  const signedIn = user !== null;

  // Restores the session from the token persisted in localStorage. A 401
  // drops the token; a network error keeps it, since it may still be valid.
  useEffect(() => {
    api
      .GET("/auth/userinfo")
      .then(({ data, response }) => {
        if (data) {
          setUser(data);
        } else if (response.status === 401) {
          void expireSession();
        }
      })
      .catch(() => {})
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  // Permissions change while a tab stays open: reload them when the tab
  // comes back into view, and when an org route refuses a request.
  useEffect(() => {
    if (!signedIn) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresher.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    const off = onOrgForbidden(() => void refresher.refreshIfStale());
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      off();
    };
  }, [signedIn, refresher]);

  // Throws with a message to show: the backend's detail (wrong password,
  // pending approval, disabled account), a NetworkError, or a fallback.
  async function login(username: string, password: string) {
    const { data, error } = await api.POST("/auth/token", {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      bodySerializer: (body) =>
        new URLSearchParams(body as Record<string, string>).toString(),
      body: { username, password, scope: "" },
    });
    if (error || !data) {
      throw new Error(extractApiError(error, t("somethingWentWrong")));
    }
    setAuthToken(data.access_token);

    try {
      const userInfo = await api.GET("/auth/userinfo");
      if (userInfo.error || !userInfo.data) {
        throw new Error(
          extractApiError(userInfo.error, t("somethingWentWrong")),
        );
      }
      setUser(userInfo.data);
    } catch (err) {
      // The sign-in failed as far as the user can tell: drop the token, or a
      // reload would bring back a session they were told did not start.
      setAuthToken(null);
      throw err;
    }
  }

  function logout() {
    setAuthToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        logout,
        refreshUser: refresher.refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
