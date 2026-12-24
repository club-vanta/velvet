import { Badge } from "@/components/ui/badge";
import { fillPlaceholders, useLanguage } from "@/lib/i18n";
import type { ApiTokenPermission } from "../lib/apiTokens";
import { TOKEN_PERMISSION_LABEL } from "../lib/tokenText";

/**
 * A token's permissions as chips: the first `max`, then "+N" for the rest.
 * Spans only, so it can sit inside a button (a template card).
 */
export function TokenPermissionChips({
  permissions,
  max = 3,
}: {
  permissions: readonly ApiTokenPermission[];
  max?: number;
}) {
  const { t } = useLanguage();
  const shown = permissions.slice(0, max);
  const rest = permissions.slice(max);
  return (
    <span className="flex flex-wrap gap-1" data-cy="token-permission-chips">
      {shown.map((p) => (
        <Badge key={p} variant="outline" data-cy="token-permission-chip">
          {t(TOKEN_PERMISSION_LABEL[p])}
        </Badge>
      ))}
      {rest.length > 0 && (
        <Badge
          variant="outline"
          data-cy="token-permission-more"
          title={rest.map((p) => t(TOKEN_PERMISSION_LABEL[p])).join(", ")}
        >
          <span aria-hidden="true">
            {fillPlaceholders(t("tokenPermMore"), [String(rest.length)])}
          </span>
          <span className="sr-only">
            {rest.map((p) => t(TOKEN_PERMISSION_LABEL[p])).join(", ")}
          </span>
        </Badge>
      )}
    </span>
  );
}
