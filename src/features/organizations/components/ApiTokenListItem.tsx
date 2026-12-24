import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import type { components } from "@/api/types";
import { fillPlaceholders, useLanguage, type TranslationKey } from "@/lib/i18n";
import { formatDate, formatDateTime } from "@/lib/format";
import { apiTokenState, type ApiTokenState } from "../lib/apiTokens";

type ApiToken = components["schemas"]["ApiToken"];

const STATE_LABEL: Record<ApiTokenState, TranslationKey> = {
  active: "apiTokenActive",
  pending: "apiTokenPending",
  disabled: "apiTokenDisabled",
  expired: "apiTokenExpired",
};

const STATE_VARIANT = {
  active: "secondary",
  pending: "outline",
  disabled: "outline",
  expired: "destructive",
} as const satisfies Record<ApiTokenState, string>;

/** One token as a link to its screen: name, status, and last use or expiry. */
export function ApiTokenListItem({
  orgId,
  token,
}: {
  orgId: string;
  token: ApiToken;
}) {
  const { t } = useLanguage();
  const state = apiTokenState(token, new Date());
  let when = t("apiTokenLastUsedNever");
  if (token.last_used_at) {
    when = fillPlaceholders(t("apiTokenLastUsedValue"), [
      formatDateTime(token.last_used_at),
    ]);
  } else if (token.expires_at) {
    when = fillPlaceholders(t("tokenExpiresValue"), [
      formatDate(token.expires_at),
    ]);
  }

  return (
    <Link
      to={`/organizations/${orgId}/tokens/${token.id}`}
      data-cy={`api-token-row-${token.id}`}
      className="flex flex-col gap-1 rounded-md border px-3 py-2 transition-colors outline-none hover:bg-secondary/50 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="truncate text-sm font-medium" data-cy="api-token-name">
        {token.name}
      </span>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <Badge variant={STATE_VARIANT[state]} data-cy="api-token-state">
          {t(STATE_LABEL[state])}
        </Badge>
        <span data-cy="api-token-when">{when}</span>
      </span>
    </Link>
  );
}
