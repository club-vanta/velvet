import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import type { components } from "@/api/types";
import { useLanguage, type TranslationKey } from "@/lib/i18n";
import { formatDate, formatDateTime } from "@/lib/format";
import {
  API_TOKEN_PERMISSIONS,
  apiTokenState,
  type ApiTokenState,
} from "../lib/apiTokens";

type ApiToken = components["schemas"]["ApiToken"];

const STATE_LABEL: Record<ApiTokenState, TranslationKey> = {
  active: "apiTokenActive",
  disabled: "apiTokenDisabled",
  expired: "apiTokenExpired",
};

const STATE_VARIANT = {
  active: "secondary",
  disabled: "outline",
  expired: "destructive",
} as const satisfies Record<ApiTokenState, string>;

/** One token: what it may do, whether it works, and its actions. */
export function ApiTokenRow({
  token,
  toggling,
  onRoll,
  onToggle,
  onDelete,
}: {
  token: ApiToken;
  /** This token's enable or disable is in flight. */
  toggling: boolean;
  onRoll: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const { t } = useLanguage();
  const state = apiTokenState(token, new Date());
  const disabled = token.status === "disabled";

  return (
    <TableRow data-cy={`api-token-row-${token.id}`}>
      <TableCell>
        <div className="font-medium" data-cy="api-token-name">
          {token.name}
        </div>
        <div
          className="text-xs text-muted-foreground"
          data-cy="api-token-permissions"
        >
          {API_TOKEN_PERMISSIONS.filter((p) =>
            token.permissions.includes(p.value),
          )
            .map((p) => t(p.label))
            .join(", ")}
        </div>
      </TableCell>
      <TableCell>
        <Badge variant={STATE_VARIANT[state]} data-cy="api-token-state">
          {t(STATE_LABEL[state])}
        </Badge>
      </TableCell>
      <TableCell className="text-sm" data-cy="api-token-expires">
        {token.expires_at
          ? formatDate(token.expires_at)
          : t("apiTokenNoExpiry")}
      </TableCell>
      <TableCell className="text-sm" data-cy="api-token-last-used">
        {token.last_used_at
          ? formatDateTime(token.last_used_at)
          : t("apiTokenNeverUsed")}
      </TableCell>
      <TableCell className="text-right whitespace-nowrap">
        <Button
          variant="ghost"
          size="sm"
          data-cy="api-token-roll"
          onClick={onRoll}
        >
          {t("rollApiToken")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          data-cy="api-token-toggle"
          disabled={toggling}
          onClick={onToggle}
        >
          {disabled ? t("enableApiToken") : t("disableApiToken")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive"
          data-cy="api-token-delete"
          onClick={onDelete}
        >
          {t("deleteApiToken")}
        </Button>
      </TableCell>
    </TableRow>
  );
}
