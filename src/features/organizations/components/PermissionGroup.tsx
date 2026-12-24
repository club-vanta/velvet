import { useId } from "react";
import { Switch } from "@/components/ui/switch";
import type { components } from "@/api/types";
import {
  PERMISSION_GROUP_LABEL,
  permissionText,
  type OrgPermission,
} from "@/domain/session";
import {
  LOCALE,
  useLanguage,
  type Lang,
  type TranslationKey,
} from "@/lib/i18n";
import type { DependencyNote } from "../hooks/useRoleDraft";

type PermissionInfo = components["schemas"]["OrgPermissionInfo"];
type PermissionGroupKey = components["schemas"]["OrgPermissionGroup"];

/** Permission names joined as a list in the UI language: "A, B and C". */
function listOf(
  keys: readonly OrgPermission[],
  lang: Lang,
  t: (key: TranslationKey) => string,
): string {
  return new Intl.ListFormat(LOCALE[lang], { type: "conjunction" }).format(
    keys.map((k) => t(permissionText(k).label)),
  );
}

/**
 * One group of the roles settings: a switch per permission with its name and
 * description. `locked` permissions show their state and cannot change; the
 * reason is in the text the switch points to.
 */
export function PermissionGroup({
  group,
  permissions,
  granted,
  isAdmin,
  disabled,
  note,
  onToggle,
}: {
  group: PermissionGroupKey;
  permissions: readonly PermissionInfo[];
  granted: ReadonlySet<OrgPermission>;
  /** The Admin role: every switch on and locked. */
  isAdmin: boolean;
  /** Nothing can change right now (a save is in flight). */
  disabled: boolean;
  note: DependencyNote | null;
  onToggle: (key: OrgPermission, on: boolean) => void;
}) {
  const { t, lang } = useLanguage();
  const headingId = useId();
  const list = (keys: readonly OrgPermission[]) => listOf(keys, lang, t);

  return (
    <section aria-labelledby={headingId} data-cy={`role-group-${group}`}>
      <h4
        id={headingId}
        className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2"
      >
        {t(PERMISSION_GROUP_LABEL[group])}
      </h4>
      <ul className="divide-y divide-border rounded-md border">
        {permissions.map((p) => {
          const reserved = p.reserved_for_admin && !isAdmin;
          const noteHere = note?.key === p.key ? note : null;
          return (
            <PermissionRow
              key={p.key}
              permission={p.key}
              checked={isAdmin || (!reserved && granted.has(p.key))}
              locked={isAdmin || reserved || disabled}
              hints={[
                reserved && t("roleReservedForAdmin"),
                !isAdmin &&
                  p.requires.length > 0 &&
                  t("roleRequires").replace("{0}", list(p.requires)),
              ]}
              note={
                noteHere &&
                t(
                  noteHere.on
                    ? noteHere.changed.length === 1
                      ? "roleAlsoOnOne"
                      : "roleAlsoOnMany"
                    : noteHere.changed.length === 1
                      ? "roleAlsoOffOne"
                      : "roleAlsoOffMany",
                ).replace("{0}", list(noteHere.changed))
              }
              onToggle={(on) => onToggle(p.key, on)}
            />
          );
        })}
      </ul>
    </section>
  );
}

function PermissionRow({
  permission,
  checked,
  locked,
  hints,
  note,
  onToggle,
}: {
  permission: OrgPermission;
  checked: boolean;
  locked: boolean;
  hints: (string | false)[];
  note: string | null;
  onToggle: (on: boolean) => void;
}) {
  const { t } = useLanguage();
  const { label, description } = permissionText(permission);
  const nameId = useId();
  const descId = useId();
  const noteId = useId();
  const shown = hints.filter((h): h is string => !!h);

  return (
    <li
      className="flex items-start justify-between gap-4 px-3 py-2.5"
      data-cy={`role-permission-${permission}`}
    >
      <div className="min-w-0 space-y-0.5">
        <p id={nameId} className="text-sm font-medium">
          {t(label)}
        </p>
        <p id={descId} className="text-xs text-muted-foreground">
          {t(description)}
          {shown.map((h) => (
            <span key={h} className="block" data-cy="role-permission-hint">
              {h}
            </span>
          ))}
        </p>
        {/* Polite: the switches it names moved without being touched. */}
        <p
          id={noteId}
          aria-live="polite"
          className="text-xs text-foreground"
          data-cy="role-permission-note"
        >
          {note}
        </p>
      </div>
      <Switch
        checked={checked}
        disabled={locked}
        onCheckedChange={onToggle}
        aria-labelledby={nameId}
        aria-describedby={note ? `${descId} ${noteId}` : descId}
        className="mt-0.5"
        data-cy="role-permission-switch"
      />
    </li>
  );
}
