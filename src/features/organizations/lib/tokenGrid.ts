// The permission grid of an API token: one row per resource with a level
// (No access, Read, Edit), plus the website form's create key. What each key
// implies and requires comes from the backend's catalog
// (GET .../api-tokens/catalog), so the grid and the backend's validation never
// disagree. The selection holds the stored keys: at most one of read and edit
// per resource, as the backend normalizes them (spec 4.3).
import type { components } from "@/api/types";
import type { ApiTokenPermission } from "./apiTokens";

type PermissionInfo = components["schemas"]["ApiTokenPermissionInfo"];
export type TokenResource = components["schemas"]["TokenResource"];
export type TokenLevel = components["schemas"]["TokenLevel"];
/** A grid row's level. `create` is a separate switch. */
export type GridLevel = "none" | "read" | "edit";
type Catalog = readonly PermissionInfo[];
type Selection = ReadonlySet<ApiTokenPermission>;

const RANK: Record<GridLevel, number> = { none: 0, read: 1, edit: 2 };

/** What a resource offers, by level, in the catalog's order. */
export function levelsOf(
  resource: TokenResource,
  catalog: Catalog,
): Partial<Record<TokenLevel, PermissionInfo>> {
  return Object.fromEntries(
    catalog.filter((p) => p.resource === resource).map((p) => [p.level, p]),
  );
}

/** The resources in catalog order, each once. */
export function resourcesOf(catalog: Catalog): TokenResource[] {
  return [...new Set(catalog.map((p) => p.resource))];
}

function gridKeyOf(
  selected: Selection,
  resource: TokenResource,
  catalog: Catalog,
): PermissionInfo | undefined {
  return catalog.find(
    (p) =>
      p.resource === resource && p.level !== "create" && selected.has(p.key),
  );
}

/** The row's level: the level of its stored read or edit key. */
export function levelOf(
  selected: Selection,
  resource: TokenResource,
  catalog: Catalog,
): GridLevel {
  const info = gridKeyOf(selected, resource, catalog);
  return info ? (info.level as GridLevel) : "none";
}

/** The stored keys plus what each implies, in catalog order. */
export function effectivePermissions(
  selected: Selection,
  catalog: Catalog,
): ApiTokenPermission[] {
  const all = new Set(selected);
  for (const p of catalog)
    if (selected.has(p.key)) p.implies.forEach((k) => all.add(k));
  return catalog.map((p) => p.key).filter((k) => all.has(k));
}

/** The stored key whose Edit includes `key`, or null when `key` is stored itself. */
export function impliedBy(
  key: ApiTokenPermission,
  selected: Selection,
  catalog: Catalog,
): ApiTokenPermission | null {
  if (selected.has(key)) return null;
  return (
    catalog.find((p) => selected.has(p.key) && p.implies.includes(key))?.key ??
    null
  );
}

/** A list as the backend stores it: catalog order, without implied keys. */
export function normalizePermissions(
  keys: readonly ApiTokenPermission[],
  catalog: Catalog,
): ApiTokenPermission[] {
  const given = new Set(keys);
  const implied = new Set(
    catalog.filter((p) => given.has(p.key)).flatMap((p) => p.implies),
  );
  return catalog
    .map((p) => p.key)
    .filter((k) => given.has(k) && !implied.has(k));
}

/**
 * Whether the caller may turn `key` on: it and everything it requires,
 * transitively, are grantable. Otherwise turning it on would add a key the
 * backend refuses with 403 (the creator cap).
 */
export function canGrant(key: ApiTokenPermission, catalog: Catalog): boolean {
  const byKey = new Map(catalog.map((p) => [p.key, p]));
  const seen = new Set<ApiTokenPermission>();
  const pending = [key];
  while (pending.length > 0) {
    const info = byKey.get(pending.pop()!);
    if (!info || !info.grantable) return false;
    if (seen.has(info.key)) continue;
    seen.add(info.key);
    pending.push(...info.requires);
  }
  return true;
}

export interface GridChange {
  next: Set<ApiTokenPermission>;
  /** Keys turned on or raised along, for the note. */
  on: ApiTokenPermission[];
  /** Keys turned off or lowered along, for the note. */
  off: ApiTokenPermission[];
  /** Something was turned off because the create key cannot be combined. */
  exclusive: boolean;
}

function isCreate(key: ApiTokenPermission, catalog: Catalog): boolean {
  return catalog.some((p) => p.key === key && p.level === "create");
}

function place(
  next: Set<ApiTokenPermission>,
  resource: TokenResource,
  level: GridLevel,
  catalog: Catalog,
): ApiTokenPermission | null {
  const current = gridKeyOf(next, resource, catalog);
  if (current) next.delete(current.key);
  if (level === "none") return null;
  const key = levelsOf(resource, catalog)[level]?.key;
  if (key) next.add(key);
  return key ?? null;
}

/**
 * Removes every stored key whose requires no longer hold, until nothing
 * changes, and adds what the keys in `raising` require. A key that loses its
 * requirement is removed, never lowered to read: a dropped `contact:edit` must
 * not leave `contact:read` behind.
 */
function settle(
  next: Set<ApiTokenPermission>,
  raising: Set<ApiTokenPermission>,
  catalog: Catalog,
) {
  for (let changed = true; changed;) {
    changed = false;
    const effective = new Set(effectivePermissions(next, catalog));
    for (const p of catalog) {
      if (!next.has(p.key)) continue;
      const missing = p.requires.filter((r) => !effective.has(r));
      if (missing.length === 0) continue;
      // A requirement the grid cannot place (unknown, or the exclusive create
      // key) drops the key instead, so the loop always ends.
      const placeable = missing.every((r) =>
        catalog.some((c) => c.key === r && c.level !== "create"),
      );
      if (raising.has(p.key) && placeable) {
        for (const r of missing) {
          const info = catalog.find((c) => c.key === r)!;
          const level = info.level as GridLevel;
          const current = levelOf(next, info.resource, catalog);
          const key = place(
            next,
            info.resource,
            RANK[current] > RANK[level] ? current : level,
            catalog,
          );
          if (key) raising.add(key);
        }
      } else {
        next.delete(p.key);
      }
      changed = true;
      break;
    }
  }
}

function diff(
  before: Selection,
  next: Set<ApiTokenPermission>,
  except: (key: ApiTokenPermission) => boolean,
  catalog: Catalog,
  exclusive: boolean,
): GridChange {
  const on: ApiTokenPermission[] = [];
  const off: ApiTokenPermission[] = [];
  for (const resource of resourcesOf(catalog)) {
    const was = gridKeyOf(before, resource, catalog);
    const now = gridKeyOf(next, resource, catalog);
    if (was?.key === now?.key) continue;
    if (now && except(now.key)) continue;
    if (was && except(was.key)) continue;
    if (
      !was ||
      (now && RANK[now.level as GridLevel] > RANK[was.level as GridLevel])
    )
      on.push(now!.key);
    else off.push(was.key);
  }
  for (const p of catalog) {
    if (p.level !== "create" || except(p.key)) continue;
    if (before.has(p.key) && !next.has(p.key)) off.push(p.key);
    if (!before.has(p.key) && next.has(p.key)) on.push(p.key);
  }
  return { next, on, off, exclusive };
}

/** Sets a row's level, and turns on or off what that needs or what needs it. */
export function setLevel(
  selected: Selection,
  resource: TokenResource,
  level: GridLevel,
  catalog: Catalog,
): GridChange {
  const next = new Set(selected);
  const raising = new Set<ApiTokenPermission>();
  const key = place(next, resource, level, catalog);
  let exclusive = false;
  if (key) {
    raising.add(key);
    for (const k of [...next])
      if (isCreate(k, catalog)) {
        next.delete(k);
        exclusive = true;
      }
  }
  settle(next, raising, catalog);
  const own = new Set(
    catalog
      .filter((p) => p.resource === resource && p.level !== "create")
      .map((p) => p.key),
  );
  return diff(selected, next, (k) => own.has(k), catalog, exclusive);
}

/**
 * Turns the website form's key on or off. It cannot be combined with any
 * other key (the backend's 422, spec 4.2), so on clears the rest.
 */
export function setCreate(
  selected: Selection,
  on: boolean,
  catalog: Catalog,
): GridChange {
  const createKeys = catalog
    .filter((p) => p.level === "create")
    .map((p) => p.key);
  const next = new Set(selected);
  let exclusive = false;
  if (on) {
    exclusive = [...next].some((k) => !createKeys.includes(k));
    next.clear();
    createKeys.forEach((k) => next.add(k));
  } else {
    createKeys.forEach((k) => next.delete(k));
  }
  return diff(
    selected,
    next,
    (k) => createKeys.includes(k),
    catalog,
    exclusive,
  );
}
