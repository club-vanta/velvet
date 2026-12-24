import { TriangleAlert } from "lucide-react";
import type { components } from "@/api/types";
import { formatDateTime } from "@/lib/format";
import { fillPlaceholders, useLanguage } from "@/lib/i18n";
import { tokenWarnings, type TokenForm } from "../lib/tokenForm";
import { effectivePermissions, impliedBy } from "../lib/tokenGrid";
import {
  TOKEN_GROUPS,
  TOKEN_PERMISSION_LABEL,
  TOKEN_RESOURCE_TEXT,
} from "../lib/tokenText";
import { expiresAtFromLocal, notBeforeFromLocal } from "../lib/tokenWindow";

type PermissionInfo = components["schemas"]["ApiTokenPermissionInfo"];

/** Step 4: everything the token will be able to do, and its restrictions. */
export function TokenSummaryStep({
  form,
  catalog,
  initial,
}: {
  form: TokenForm;
  catalog: readonly PermissionInfo[];
  initial?: TokenForm;
}) {
  const { t } = useLanguage();
  const selected = new Set(form.permissions);
  const effective = effectivePermissions(selected, catalog);
  const resourceOf = new Map(catalog.map((p) => [p.key, p.resource]));
  const notBefore = notBeforeFromLocal(form.notBefore);
  const expires = expiresAtFromLocal(form.expires);
  const warnings = tokenWarnings(form, catalog, initial);

  return (
    <div className="space-y-4" data-cy="token-summary">
      {warnings.length > 0 && (
        <ul className="space-y-1.5" data-cy="token-warnings">
          {warnings.map((w) => (
            <li
              key={w}
              className="flex items-start gap-2 rounded-md border border-amber-600/40 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:bg-amber-950/40 dark:text-amber-100"
              data-cy="token-warning"
            >
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {t(w)}
            </li>
          ))}
        </ul>
      )}
      <dl className="space-y-3 text-sm">
        <div>
          <dt className="text-xs font-medium text-muted-foreground">
            {t("tokenSummaryName")}
          </dt>
          <dd className="break-words" data-cy="token-summary-name">
            {form.name.trim()}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-muted-foreground">
            {t("tokenSummaryPermissions")}
          </dt>
          <dd>
            {TOKEN_GROUPS.map((group) => {
              const keys = effective.filter((k) => {
                const resource = resourceOf.get(k);
                return (
                  resource && TOKEN_RESOURCE_TEXT[resource].group === group.key
                );
              });
              if (keys.length === 0) return null;
              return (
                <div key={group.key} className="mt-1.5">
                  <p className="text-xs text-muted-foreground">
                    {t(group.label)}
                  </p>
                  <ul data-cy={`token-summary-${group.key}`}>
                    {keys.map((k) => (
                      <li key={k} data-cy="token-summary-permission">
                        {t(TOKEN_PERMISSION_LABEL[k])}
                        {impliedBy(k, selected, catalog) && (
                          <span className="text-muted-foreground">
                            {" "}
                            ({t("tokenIncludedByEdit")})
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-muted-foreground">
            {t("tokenSummaryRestrictions")}
          </dt>
          <dd>
            <ul data-cy="token-summary-restrictions">
              <li data-cy="token-summary-ip-in">
                {t("tokenIpAllow")}:{" "}
                {form.ipIn.length > 0 ? form.ipIn.join(", ") : t("tokenAnyIp")}
              </li>
              {form.ipNotIn.length > 0 && (
                <li data-cy="token-summary-ip-not-in">
                  {t("tokenIpBlock")}: {form.ipNotIn.join(", ")}
                </li>
              )}
              <li data-cy="token-summary-not-before">
                {notBefore
                  ? fillPlaceholders(t("tokenValidFromValue"), [
                      formatDateTime(notBefore.toISOString()),
                    ])
                  : t("tokenNoValidFrom")}
              </li>
              <li data-cy="token-summary-expires">
                {expires
                  ? fillPlaceholders(t("tokenExpiresValue"), [
                      formatDateTime(expires.toISOString()),
                    ])
                  : t("tokenNeverExpires")}
              </li>
            </ul>
          </dd>
        </div>
      </dl>
    </div>
  );
}
