import { Link } from "react-router-dom";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/lib/i18n";
import { ApiTokensForbiddenError, useApiTokens } from "./api/useApiTokens";
import { ApiTokenListItem } from "./components/ApiTokenListItem";
import { SubPageHeader } from "./components/SubPageHeader";

/**
 * /organizations/:orgId/tokens: the org's API tokens, each opening its screen.
 * Only who has `api_tokens:manage` (`canManage`) may see them: anyone else
 * gets a line saying so, and the list is not requested.
 */
export function OrgTokensPage({
  orgId,
  canManage,
}: {
  orgId: string;
  canManage: boolean;
}) {
  const { t } = useLanguage();
  const tokensQ = useApiTokens(orgId, { enabled: canManage });
  // A refetch that fails keeps the cached list: it stays, under the error.
  const tokens = tokensQ.data;
  // A 403 can still come if the role changed since the session loaded.
  const forbidden =
    !canManage || tokensQ.error instanceof ApiTokensForbiddenError;

  return (
    <div className="space-y-6">
      <SubPageHeader
        title={t("apiTokens")}
        backTo={`/organizations/${orgId}`}
        backLabel={t("backToOrgSettings")}
        action={
          tokens && (
            <Button
              size="sm"
              data-cy="api-token-new"
              nativeButton={false}
              render={<Link to={`/organizations/${orgId}/tokens/new`} />}
            >
              {t("newApiToken")}
            </Button>
          )
        }
      />
      {forbidden ? (
        <p
          className="text-sm text-muted-foreground"
          data-cy="api-tokens-forbidden"
        >
          {t("apiTokensForbidden")}
        </p>
      ) : (
        <>
          {tokensQ.isLoading && (
            <div className="space-y-2" data-cy="api-tokens-loading">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          )}
          {tokensQ.isError && (
            <Alert variant="destructive" data-cy="api-tokens-error">
              <AlertDescription className="flex items-center justify-between">
                {t("failedLoadApiTokens")}
                {/* A query with data keeps its error while it refetches: no second click. */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => tokensQ.refetch()}
                  disabled={tokensQ.isFetching}
                >
                  {t("retry")}
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {tokens &&
            (tokens.length > 0 ? (
              <nav aria-label={t("apiTokens")}>
                <ul className="space-y-2" data-cy="api-token-list">
                  {tokens.map((token) => (
                    <li key={token.id}>
                      <ApiTokenListItem orgId={orgId} token={token} />
                    </li>
                  ))}
                </ul>
              </nav>
            ) : (
              <p
                className="text-sm text-muted-foreground"
                data-cy="api-tokens-empty"
              >
                {t("apiTokensEmpty")}
              </p>
            ))}
        </>
      )}
    </div>
  );
}
