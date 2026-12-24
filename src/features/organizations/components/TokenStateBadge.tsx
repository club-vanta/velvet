import { Badge } from "@/components/ui/badge";
import type { components } from "@/api/types";
import { useLanguage, type TranslationKey } from "@/lib/i18n";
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

/** The status of a token: active, not valid yet, disabled or expired. */
export function TokenStateBadge({ token }: { token: ApiToken }) {
  const { t } = useLanguage();
  const state = apiTokenState(token, new Date());
  return (
    <Badge variant={STATE_VARIANT[state]} data-cy="api-token-state">
      {t(STATE_LABEL[state])}
    </Badge>
  );
}
