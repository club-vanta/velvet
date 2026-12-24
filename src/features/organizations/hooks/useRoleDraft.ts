import { useEffect, useRef, useState } from "react";
import { useBlocker, useNavigate } from "react-router-dom";
import type { components } from "@/api/types";
import type { OrgPermission } from "@/domain/session";
import { samePermissions, setPermission } from "../lib/rolePermissions";

type OrgRole = components["schemas"]["OrgRolePublic"];
type PermissionInfo = components["schemas"]["OrgPermissionInfo"];

/** What the last switch also changed, for the note under it. */
export type DependencyNote = {
  key: OrgPermission;
  on: boolean;
  changed: OrgPermission[];
};

/**
 * The unsaved permissions of `role`. Nothing is sent until the caller saves:
 * the draft is the role's permissions with the switches the viewer moved.
 * While it differs from the saved role, leaving the page asks first
 * (`blocker` for links inside the app, the browser's own prompt for a reload
 * or a closed tab). `leave` navigates on purpose (after a create or a
 * delete) without asking.
 */
export function useRoleDraft(
  role: OrgRole | undefined,
  catalog: readonly PermissionInfo[],
) {
  const [draft, setDraft] = useState<{
    roleId: string;
    permissions: ReadonlySet<OrgPermission>;
  } | null>(null);
  const [note, setNote] = useState<
    (DependencyNote & { roleId: string }) | null
  >(null);

  const own = role && draft?.roleId === role.id ? draft.permissions : null;
  const permissions: ReadonlySet<OrgPermission> =
    own ?? new Set(role?.permissions);
  const dirty = !!own && !!role && !samePermissions(own, role.permissions);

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

  function toggle(key: OrgPermission, on: boolean) {
    if (!role) return;
    const { next, changed } = setPermission(permissions, key, on, catalog);
    // Back to the saved permissions is no draft: a later refetch with new
    // permissions must not turn an old copy into phantom changes.
    setDraft(
      samePermissions(next, role.permissions)
        ? null
        : { roleId: role.id, permissions: next },
    );
    setNote(changed.length > 0 ? { roleId: role.id, key, on, changed } : null);
  }

  function discard() {
    setDraft(null);
    setNote(null);
  }

  function leave(to: string, opts?: { replace?: boolean }) {
    leavingRef.current = true;
    navigate(to, opts);
  }

  return {
    permissions,
    dirty,
    // Also when the switches end up back where they were saved.
    note: role && note?.roleId === role.id ? note : null,
    toggle,
    discard,
    leave,
    blocker,
  };
}
