import { useEffect, useState } from "react";
import { useBlocker } from "react-router-dom";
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
 * or a closed tab).
 */
export function useRoleDraft(
  role: OrgRole | undefined,
  catalog: readonly PermissionInfo[],
) {
  const [draft, setDraft] = useState<{
    roleId: string;
    permissions: ReadonlySet<OrgPermission>;
  } | null>(null);
  const [note, setNote] = useState<DependencyNote | null>(null);

  const own = role && draft?.roleId === role.id ? draft.permissions : null;
  const permissions: ReadonlySet<OrgPermission> =
    own ?? new Set(role?.permissions);
  const dirty = !!own && !!role && !samePermissions(own, role.permissions);

  // Only leaving the page: a search or hash change keeps the section mounted.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function toggle(key: OrgPermission, on: boolean) {
    if (!role) return;
    const { next, changed } = setPermission(permissions, key, on, catalog);
    setDraft({ roleId: role.id, permissions: next });
    setNote(changed.length > 0 ? { key, on, changed } : null);
  }

  function discard() {
    setDraft(null);
    setNote(null);
  }

  return {
    permissions,
    dirty,
    note: own ? note : null,
    toggle,
    discard,
    blocker,
  };
}
