// The create and edit form of an API token: its state, the request bodies,
// and the checks the backend makes on the token that would be stored
// (spec 13.2), so the form says what is wrong before it is sent.
import type { components } from "@/api/types";
import type { TranslationKey } from "@/lib/i18n";
import type { ApiTokenPermission } from "./apiTokens";
import {
  canGrant,
  effectivePermissions,
  normalizePermissions,
} from "./tokenGrid";
import {
  NO_DATE,
  daysFrom,
  expiresAtFromLocal,
  localFromIso,
  notBeforeFromLocal,
  type LocalDateTime,
} from "./tokenWindow";

type ApiToken = components["schemas"]["ApiToken"];
type Catalog = components["schemas"]["ApiTokenCatalog"];
type CreateBody = components["schemas"]["ApiTokenCreateRequest"];
type UpdateBody = components["schemas"]["ApiTokenUpdateRequest"];

export interface TokenForm {
  name: string;
  /** Stored keys, in catalog order. */
  permissions: ApiTokenPermission[];
  ipIn: string[];
  ipNotIn: string[];
  notBefore: LocalDateTime;
  expires: LocalDateTime;
}

export const EMPTY_TOKEN_FORM: TokenForm = {
  name: "",
  permissions: [],
  ipIn: [],
  ipNotIn: [],
  notBefore: NO_DATE,
  expires: NO_DATE,
};

/** A template only fills the form; `expiresInDays` is its suggested expiry. */
export function formFromTemplate(
  permissions: readonly ApiTokenPermission[],
  catalog: Catalog,
  opts: { name: string; expiresInDays?: number; now: Date },
): TokenForm {
  return applyTemplate(EMPTY_TOKEN_FORM, permissions, catalog, opts);
}

/**
 * A template picked on a form already filled in: it replaces the permissions
 * and the expiry (none when it suggests none), names the token only when it
 * has no name yet, and keeps the IP filter and the start.
 */
export function applyTemplate(
  form: TokenForm,
  permissions: readonly ApiTokenPermission[],
  catalog: Catalog,
  {
    name,
    expiresInDays,
    now,
  }: { name: string; expiresInDays?: number; now: Date },
): TokenForm {
  return {
    ...form,
    name: form.name.trim() === "" ? name : form.name,
    permissions: normalizePermissions(permissions, catalog.permissions),
    expires: expiresInDays
      ? { date: daysFrom(now, expiresInDays), time: "" }
      : NO_DATE,
  };
}

/** Whether picking a template would replace something the viewer set. */
export function templateWouldOverwrite(form: TokenForm): boolean {
  return form.permissions.length > 0 || form.expires.date !== "";
}

/** An existing token in the form. The IP entries stay as the API sent them. */
export function formFromToken(token: ApiToken): TokenForm {
  return {
    name: token.name,
    permissions: token.permissions,
    ipIn: token.ip_filter.in,
    ipNotIn: token.ip_filter.not_in,
    notBefore: localFromIso(token.not_before, "start"),
    expires: localFromIso(token.expires_at, "end"),
  };
}

const iso = (d: Date | null) => (d ? d.toISOString() : null);
const sameDate = (a: LocalDateTime, b: LocalDateTime) =>
  a.date === b.date && (a.date === "" || a.time === b.time);
const sameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);
const sameSet = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((v) => b.includes(v));

export function createBody(form: TokenForm): CreateBody {
  return {
    name: form.name.trim(),
    permissions: form.permissions,
    not_before: iso(notBeforeFromLocal(form.notBefore)),
    expires_at: iso(expiresAtFromLocal(form.expires)),
    ip_filter: { in: form.ipIn, not_in: form.ipNotIn },
  };
}

/**
 * The PATCH with only what changed (spec 14.3): sending an unchanged past
 * `expires_at` would fail, and an expired token could not be renamed.
 * `permissions` and `ip_filter` go whole when they changed; a cleared date
 * goes as null.
 */
export function updateBody(initial: TokenForm, form: TokenForm): UpdateBody {
  const body: UpdateBody = {};
  const name = form.name.trim();
  if (name !== initial.name) body.name = name;
  if (!sameSet(form.permissions, initial.permissions))
    body.permissions = form.permissions;
  if (!sameDate(form.notBefore, initial.notBefore))
    body.not_before = iso(notBeforeFromLocal(form.notBefore));
  if (!sameDate(form.expires, initial.expires))
    body.expires_at = iso(expiresAtFromLocal(form.expires));
  if (
    !sameList(form.ipIn, initial.ipIn) ||
    !sameList(form.ipNotIn, initial.ipNotIn)
  )
    body.ip_filter = { in: form.ipIn, not_in: form.ipNotIn };
  return body;
}

export interface FormProblem {
  field: "permissions" | "notBefore" | "expires";
  message: TranslationKey;
  values: string[];
}

const CONTACT: readonly ApiTokenPermission[] = ["contact:read", "contact:edit"];

/**
 * What the backend would refuse in the token as it would be stored. In an
 * edit (`initial` given) that only renames, nothing is checked, as in the
 * backend; the expiry must be in the future only when it is sent.
 */
export function formProblems(
  form: TokenForm,
  catalog: Catalog,
  { now, initial }: { now: Date; initial?: TokenForm },
): FormProblem[] {
  const problems: FormProblem[] = [];
  if (initial) {
    const changed = Object.keys(updateBody(initial, form));
    if (changed.every((k) => k === "name")) return problems;
  }
  if (form.permissions.length === 0)
    problems.push({
      field: "permissions",
      message: "tokenNoPermissions",
      values: [],
    });
  // A template can bring a key the caller may not give (the creator cap).
  const kept = new Set(initial?.permissions);
  if (
    form.permissions.some(
      (k) => !kept.has(k) && !canGrant(k, catalog.permissions),
    )
  )
    problems.push({
      field: "permissions",
      message: "tokenNotGrantable",
      values: [],
    });
  const notBefore = notBeforeFromLocal(form.notBefore);
  const expires = expiresAtFromLocal(form.expires);
  const expiresSent = !initial || !sameDate(form.expires, initial.expires);
  if (expires && expiresSent && expires <= now)
    problems.push({
      field: "expires",
      message: "tokenExpiresPast",
      values: [],
    });

  const effective = effectivePermissions(
    new Set(form.permissions),
    catalog.permissions,
  );
  if (effective.some((k) => CONTACT.includes(k))) {
    const days = catalog.limits.contact_max_days;
    const latest = new Date(now.getTime() + days * 86_400_000);
    if (!expires || expires > latest)
      problems.push({
        field: "expires",
        message: "tokenContactExpiry",
        values: [String(days)],
      });
  }
  if (notBefore && expires && notBefore >= expires)
    problems.push({
      field: "notBefore",
      message: "tokenWindowReversed",
      values: [],
    });
  return problems;
}

/** What the summary warns about (spec 14.2). */
export function tokenWarnings(
  form: TokenForm,
  catalog: readonly Catalog["permissions"][number][],
  initial?: TokenForm,
): TranslationKey[] {
  const effective = effectivePermissions(new Set(form.permissions), catalog);
  const levelOf = new Map(catalog.map((p) => [p.key, p.level]));
  const lostCreate = initial?.permissions.some(
    (k) => levelOf.get(k) === "create" && !form.permissions.includes(k),
  );
  return [
    effective.some((k) => CONTACT.includes(k)) && "tokenWarnContact",
    !form.expires.date && "tokenWarnNoExpiry",
    effective.some((k) => levelOf.get(k) === "edit") &&
      form.ipIn.length === 0 &&
      "tokenWarnEditNoIp",
    lostCreate && "tokenWarnLosesCreate",
  ].filter((w): w is TranslationKey => !!w);
}
