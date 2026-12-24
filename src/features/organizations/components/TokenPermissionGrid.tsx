import { useState } from "react";
import type { components } from "@/api/types";
import { LOCALE, fillPlaceholders, useLanguage } from "@/lib/i18n";
import type { ApiTokenPermission } from "../lib/apiTokens";
import {
  setCreate,
  setLevel,
  type GridChange,
  type TokenResource,
} from "../lib/tokenGrid";
import {
  TOKEN_GROUPS,
  TOKEN_PERMISSION_LABEL,
  resourcesInGroup,
} from "../lib/tokenText";
import { TokenResourceRow } from "./TokenResourceRow";

type PermissionInfo = components["schemas"]["ApiTokenPermissionInfo"];

/**
 * The permission grid: a section per group, a row per resource the catalog
 * has. A change that turns other keys on or off says so under its row.
 */
export function TokenPermissionGrid({
  catalog,
  permissions,
  onChange,
}: {
  catalog: readonly PermissionInfo[];
  permissions: readonly ApiTokenPermission[];
  /** The new stored keys, in catalog order. */
  onChange: (next: ApiTokenPermission[]) => void;
}) {
  const { t, lang } = useLanguage();
  const [note, setNote] = useState<{
    resource: TokenResource;
    text: string;
  } | null>(null);
  const selected = new Set(permissions);
  const inCatalog = new Set(catalog.map((p) => p.resource));
  const list = (keys: readonly ApiTokenPermission[]) =>
    new Intl.ListFormat(LOCALE[lang], { type: "conjunction" }).format(
      keys.map((k) => t(TOKEN_PERMISSION_LABEL[k])),
    );

  function apply(resource: TokenResource, change: GridChange) {
    const parts = [
      change.on.length > 0 &&
        fillPlaceholders(t("tokenAlsoOn"), [list(change.on)]),
      change.off.length > 0 &&
        fillPlaceholders(
          t(change.exclusive ? "tokenExclusiveOff" : "tokenAlsoOff"),
          [list(change.off)],
        ),
    ].filter(Boolean);
    setNote(parts.length > 0 ? { resource, text: parts.join(" ") } : null);
    onChange(catalog.map((p) => p.key).filter((k) => change.next.has(k)));
  }

  return (
    <div className="space-y-4">
      {TOKEN_GROUPS.map((group) => {
        const resources = resourcesInGroup(group.key).filter((r) =>
          inCatalog.has(r),
        );
        if (resources.length === 0) return null;
        return (
          <section key={group.key} data-cy={`token-group-${group.key}`}>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {t(group.label)}
            </h3>
            <ul className="divide-y divide-border rounded-md border">
              {resources.map((resource) => (
                <TokenResourceRow
                  key={resource}
                  resource={resource}
                  catalog={catalog}
                  selected={selected}
                  note={note?.resource === resource ? note.text : null}
                  onLevel={(level) =>
                    apply(
                      resource,
                      setLevel(selected, resource, level, catalog),
                    )
                  }
                  onCreate={(on) =>
                    apply(resource, setCreate(selected, on, catalog))
                  }
                />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
