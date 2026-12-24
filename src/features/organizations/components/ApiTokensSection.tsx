import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";
import {
  ApiTokensForbiddenError,
  useApiTokens,
  useUpdateApiToken,
} from "../api/useApiTokens";
import { ApiTokenRow } from "./ApiTokenRow";
import { ApiTokenDialog } from "./ApiTokenDialog";
import { DeleteApiTokenDialog } from "./DeleteApiTokenDialog";
import { RollApiTokenDialog } from "./RollApiTokenDialog";

type ApiToken = components["schemas"]["ApiToken"];

type OpenDialog =
  | { kind: "create" }
  | { kind: "edit"; token: ApiToken }
  | { kind: "roll"; token: ApiToken }
  | { kind: "delete"; token: ApiToken };

const COLUMNS = 5;

/**
 * The org's API tokens, for integrations such as the site's sign-up form.
 * Only who has `api_tokens:manage` (`canManage`) may see them: anyone else
 * gets a line saying so, and the list is not requested.
 */
export function ApiTokensSection({
  orgId,
  canManage,
}: {
  orgId: string;
  canManage: boolean;
}) {
  const { t } = useLanguage();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const tokensQ = useApiTokens(orgId, { enabled: canManage });
  const update = useUpdateApiToken(orgId);
  const tokens = tokensQ.data ?? [];
  // A 403 can still come if the role changed since the session loaded.
  const forbidden =
    !canManage || tokensQ.error instanceof ApiTokensForbiddenError;
  const close = () => setDialog(null);

  return (
    <section className="space-y-4" data-cy="api-tokens-section">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          {t("apiTokens")}
        </h2>
        {/* Not before the list answers, which may be a 403. */}
        {!tokensQ.isPending && !forbidden && (
          <Button
            size="sm"
            data-cy="api-token-new"
            onClick={() => setDialog({ kind: "create" })}
          >
            {t("newApiToken")}
          </Button>
        )}
      </div>

      {forbidden ? (
        <p
          className="text-sm text-muted-foreground"
          data-cy="api-tokens-forbidden"
        >
          {t("apiTokensForbidden")}
        </p>
      ) : (
        <>
          {tokensQ.isError && (
            <Alert variant="destructive" data-cy="api-tokens-error">
              <AlertDescription className="flex items-center justify-between">
                {t("failedLoadApiTokens")}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => tokensQ.refetch()}
                >
                  {t("retry")}
                </Button>
              </AlertDescription>
            </Alert>
          )}
          <div className="rounded-md border">
            <Table data-cy="api-tokens-table">
              <TableHeader>
                <TableRow>
                  <TableHead>{t("name")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                  <TableHead>{t("apiTokenExpires")}</TableHead>
                  <TableHead>{t("apiTokenLastUsed")}</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {tokensQ.isLoading && (
                  <TableRow data-cy="api-token-row-loading">
                    {Array.from({ length: COLUMNS }).map((_, i) => (
                      <TableCell key={i}>
                        <Skeleton className="h-4 w-16" />
                      </TableCell>
                    ))}
                  </TableRow>
                )}
                {tokensQ.isSuccess && tokens.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={COLUMNS}
                      className="text-center text-muted-foreground py-6"
                      data-cy="api-tokens-empty"
                    >
                      {t("apiTokensEmpty")}
                    </TableCell>
                  </TableRow>
                )}
                {tokens.map((token) => (
                  <ApiTokenRow
                    key={token.id}
                    token={token}
                    toggling={
                      update.isPending && update.variables?.tokenId === token.id
                    }
                    onEdit={() => setDialog({ kind: "edit", token })}
                    onRoll={() => setDialog({ kind: "roll", token })}
                    onToggle={() =>
                      update.mutate({
                        tokenId: token.id,
                        body: {
                          status:
                            token.status === "disabled" ? "active" : "disabled",
                        },
                      })
                    }
                    onDelete={() => setDialog({ kind: "delete", token })}
                  />
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {dialog?.kind === "create" && (
        <ApiTokenDialog orgId={orgId} onClose={close} />
      )}
      {dialog?.kind === "edit" && (
        <ApiTokenDialog orgId={orgId} token={dialog.token} onClose={close} />
      )}
      {dialog?.kind === "roll" && (
        <RollApiTokenDialog
          orgId={orgId}
          token={dialog.token}
          onClose={close}
        />
      )}
      {dialog?.kind === "delete" && (
        <DeleteApiTokenDialog
          orgId={orgId}
          token={dialog.token}
          onClose={close}
        />
      )}
    </section>
  );
}
