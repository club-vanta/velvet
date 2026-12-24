import { useId } from "react";
import { Switch } from "@/components/ui/switch";
import type { components } from "@/api/types";
import { cn } from "@/lib/utils";
import { useLanguage, type TranslationKey } from "@/lib/i18n";
import {
  canGrant,
  levelOf,
  levelsOf,
  type GridLevel,
  type TokenResource,
} from "../lib/tokenGrid";
import { TOKEN_RESOURCE_TEXT } from "../lib/tokenText";
import type { ApiTokenPermission } from "../lib/apiTokens";

type PermissionInfo = components["schemas"]["ApiTokenPermissionInfo"];

const RANK: Record<GridLevel, number> = { none: 0, read: 1, edit: 2 };

const LEVELS: readonly { level: GridLevel; label: TranslationKey }[] = [
  { level: "none", label: "tokenLevelNone" },
  { level: "read", label: "tokenLevelRead" },
  { level: "edit", label: "tokenLevelEdit" },
];

/**
 * One resource of the grid: its text and a "No access / Read / Edit" choice.
 * Native radios, so keyboard and screen readers get a radio group. A level
 * the resource lacks, or one the caller cannot grant, is disabled.
 * `registrations` adds the website form's switch.
 */
export function TokenResourceRow({
  resource,
  catalog,
  selected,
  note,
  onLevel,
  onCreate,
}: {
  resource: TokenResource;
  catalog: readonly PermissionInfo[];
  selected: ReadonlySet<ApiTokenPermission>;
  /** What the last change here also changed, for the polite note. */
  note: string | null;
  onLevel: (level: GridLevel) => void;
  onCreate: (on: boolean) => void;
}) {
  const { t } = useLanguage();
  const nameId = useId();
  const hintId = useId();
  const noteId = useId();
  const createId = useId();
  const levels = levelsOf(resource, catalog);
  const current = levelOf(selected, resource, catalog);
  const text = TOKEN_RESOURCE_TEXT[resource];
  const blocked = LEVELS.filter(
    ({ level }) =>
      level !== "none" &&
      levels[level] &&
      !canGrant(levels[level].key, catalog),
  );
  const create = levels.create;

  return (
    <li
      className="space-y-2 px-3 py-2.5"
      data-cy={`token-resource-${resource}`}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <p id={nameId} className="text-sm font-medium">
            {t(text.label)}
          </p>
          <p id={hintId} className="text-xs text-muted-foreground">
            {t(text.hint)}
            {blocked.map(({ level, label }) => (
              <span key={level} className="block" data-cy="token-cannot-grant">
                {t(label)}: {t("tokenCannotGrant")}
              </span>
            ))}
          </p>
        </div>
        <div
          role="radiogroup"
          aria-labelledby={nameId}
          aria-describedby={note ? `${hintId} ${noteId}` : hintId}
          className="inline-flex shrink-0 self-start rounded-md border p-0.5"
          data-cy="token-level"
        >
          {LEVELS.map(({ level, label }) => {
            const info = level === "none" ? undefined : levels[level];
            // Lowering a level only takes access away, which the creator
            // cap allows: only a level that adds access needs the grant.
            const raises = RANK[level] > RANK[current];
            const disabled =
              level !== "none" &&
              (!info || (raises && !canGrant(info.key, catalog)));
            return (
              <label
                key={level}
                className={cn(
                  "rounded px-2.5 py-1 text-xs has-focus-visible:ring-2 has-focus-visible:ring-ring",
                  current === level
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground",
                  disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
                )}
                data-cy={`token-level-${level}`}
              >
                <input
                  type="radio"
                  className="sr-only"
                  name={nameId}
                  value={level}
                  checked={current === level}
                  disabled={disabled}
                  onChange={() => onLevel(level)}
                />
                {t(label)}
              </label>
            );
          })}
        </div>
      </div>
      {create && (
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p id={createId} className="text-sm">
              {t("tokenCreateFromSite")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("tokenCreateFromSiteHint")}
              {!canGrant(create.key, catalog) && (
                <span className="block">{t("tokenCannotGrant")}</span>
              )}
            </p>
          </div>
          <Switch
            checked={selected.has(create.key)}
            disabled={!canGrant(create.key, catalog)}
            onCheckedChange={onCreate}
            aria-labelledby={createId}
            data-cy="token-create-switch"
          />
        </div>
      )}
      <p
        id={noteId}
        aria-live="polite"
        className="text-xs text-foreground"
        data-cy="token-resource-note"
      >
        {note}
      </p>
    </li>
  );
}
