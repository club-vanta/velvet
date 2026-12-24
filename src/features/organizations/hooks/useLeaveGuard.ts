import { useEffect, useRef } from "react";
import { useBlocker, useNavigate, type Blocker } from "react-router-dom";

/**
 * Asks before leaving a screen with unsaved changes: `blocker` for links
 * inside the app, the browser's own prompt for a reload or a closed tab.
 * `leave` navigates on purpose (after a create or a delete) without asking.
 */
export function useLeaveGuard(dirty: boolean): {
  blocker: Blocker;
  leave(to: string, opts?: { replace?: boolean }): void;
} {
  const navigate = useNavigate();
  // The predicate reads the last render's `dirty`, so a discard in the same
  // handler as a navigate would still be blocked: `leave` sets this first.
  const leavingRef = useRef(false);
  // Only leaving the page: a search or hash change keeps the screen mounted.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      !leavingRef.current &&
      dirty &&
      currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      // Older Safari and Firefox prompt only with returnValue set.
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function leave(to: string, opts?: { replace?: boolean }) {
    leavingRef.current = true;
    navigate(to, opts);
  }

  return { blocker, leave };
}
