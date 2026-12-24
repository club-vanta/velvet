import { Link } from "react-router-dom";
import type { components } from "@/api/types";
import { fillPlaceholders, useLanguage } from "@/lib/i18n";
import { formatDate, formatDateTime } from "@/lib/format";
import { TokenStateBadge } from "./TokenStateBadge";

type ApiToken = components["schemas"]["ApiToken"];

/** One token as a link to its screen: name, status, and last use or expiry. */
export function ApiTokenListItem({
  orgId,
  token,
}: {
  orgId: string;
  token: ApiToken;
}) {
  const { t } = useLanguage();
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
        <TokenStateBadge token={token} />
        <span data-cy="api-token-when">{when}</span>
      </span>
    </Link>
  );
}
