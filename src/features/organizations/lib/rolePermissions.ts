// The permission switches of a role. Which permission needs which, and the
// groups, come from the backend's catalog (GET roles): nothing here hardcodes
// them, so the backend's validation and the UI never disagree.
import type { components } from "@/api/types";
import type { OrgPermission } from "@/domain/session";

type PermissionInfo = components["schemas"]["OrgPermissionInfo"];
type PermissionGroup = components["schemas"]["OrgPermissionGroup"];

/**
 * Turns `key` on or off in a copy of `current`. On also turns on what it
 * requires, off also turns off whatever requires it, both transitively, so
 * the result always passes the backend's check. `changed` lists the
 * permissions switched along, in catalog order, for the note under the
 * switch.
 */
export function setPermission(
  current: ReadonlySet<OrgPermission>,
  key: OrgPermission,
  on: boolean,
  catalog: readonly PermissionInfo[],
): { next: Set<OrgPermission>; changed: OrgPermission[] } {
  const next = new Set(current);
  const requiresOf = new Map(catalog.map((p) => [p.key, p.requires]));
  const pending = [key];
  while (pending.length > 0) {
    const k = pending.pop()!;
    if (on) {
      next.add(k);
      pending.push(...(requiresOf.get(k) ?? []).filter((r) => !next.has(r)));
    } else {
      next.delete(k);
      pending.push(
        ...catalog
          .filter((p) => next.has(p.key) && p.requires.includes(k))
          .map((p) => p.key),
      );
    }
  }
  const changed = catalog
    .map((p) => p.key)
    .filter((k) => k !== key && next.has(k) !== current.has(k));
  return { next, changed };
}

/** The catalog by group, both in the order the backend sends them. */
export function groupCatalog(
  catalog: readonly PermissionInfo[],
): { group: PermissionGroup; permissions: PermissionInfo[] }[] {
  const groups = new Map<PermissionGroup, PermissionInfo[]>();
  for (const p of catalog) {
    const list = groups.get(p.group);
    if (list) list.push(p);
    else groups.set(p.group, [p]);
  }
  return [...groups].map(([group, permissions]) => ({ group, permissions }));
}

/** The whole list a PATCH sends, in catalog order. */
export function inCatalogOrder(
  permissions: ReadonlySet<OrgPermission>,
  catalog: readonly PermissionInfo[],
): OrgPermission[] {
  return catalog.map((p) => p.key).filter((k) => permissions.has(k));
}

/** Whether `a` holds exactly the permissions in `b`. */
export function samePermissions(
  a: ReadonlySet<OrgPermission>,
  b: readonly OrgPermission[],
): boolean {
  const other = new Set(b);
  return a.size === other.size && [...a].every((k) => other.has(k));
}
