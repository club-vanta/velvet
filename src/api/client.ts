import createClient, { type Middleware } from "openapi-fetch";
import { NetworkError } from "./errors";
import type { paths } from "./types";

// Run `npm run generate:api` to regenerate types from the backend OpenAPI schema.
// If the backend URL changes, update VITE_API_BASE_URL in your .env file.

const TOKEN_KEY = "auth_token";

let _token: string | null = localStorage.getItem(TOKEN_KEY);

/** Called by AuthContext when the token is set or cleared. */
export function setAuthToken(token: string | null): void {
  _token = token;
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

/** The current token, or null when signed out. */
export function getAuthToken(): string | null {
  return _token;
}

let sessionExpiredHandler: (() => Promise<void>) | null = null;

/**
 * Registers what to clean up when the server rejects the token, with the
 * token already unusable: the composition root passes the alerts feature's
 * local cleanup, so this layer does not import a feature.
 */
export function onSessionExpired(handler: () => Promise<void>): void {
  sessionExpiredHandler = handler;
}

/** Drops the invalid token, then runs the registered cleanup (best effort). */
export async function expireSession(): Promise<void> {
  setAuthToken(null);
  try {
    await sessionExpiredHandler?.();
  } catch {
    // Cleanup must never block the sign-out.
  }
}

const authMiddleware: Middleware = {
  async onRequest({ request }) {
    if (_token) {
      request.headers.set("Authorization", `Bearer ${_token}`);
    }
    return request;
  },
};

// fetch() rejects with a TypeError when the request never got a response.
// Any other error (an aborted request) is rethrown as is.
const networkErrorMiddleware: Middleware = {
  onError({ error }) {
    if (error instanceof TypeError) return new NetworkError({ cause: error });
  },
};

const unauthorizedMiddleware: Middleware = {
  async onResponse({ response, request }) {
    if (
      response.status === 401 &&
      request.headers.get("Authorization") !== null &&
      !request.url.includes("/auth/token")
    ) {
      await expireSession();
      if (window.location.pathname !== "/") {
        window.location.replace("/");
      }
    }
    return response;
  },
};

let orgForbiddenHandler: (() => void) | null = null;

/**
 * Registers what to do when an org route answers 403: the viewer's
 * permissions in that org may have changed since the session loaded.
 * Returns the function that removes it.
 */
export function onOrgForbidden(handler: () => void): () => void {
  orgForbiddenHandler = handler;
  return () => {
    if (orgForbiddenHandler === handler) orgForbiddenHandler = null;
  };
}

// Every org-scoped route is /organizations/{org_id} or under it.
const ORG_ROUTE = /\/organizations\/[^/]+/;

const forbiddenMiddleware: Middleware = {
  onResponse({ response, request }) {
    if (
      response.status === 403 &&
      request.headers.get("Authorization") !== null &&
      ORG_ROUTE.test(new URL(request.url).pathname)
    ) {
      orgForbiddenHandler?.();
    }
    return response;
  },
};

export const api = createClient<paths>({
  baseUrl:
    import.meta.env.VITE_API_BASE_URL ??
    "https://api-alter-tracker.club-vanta.com",
});

api.use(authMiddleware);
api.use(networkErrorMiddleware);
api.use(unauthorizedMiddleware);
api.use(forbiddenMiddleware);
