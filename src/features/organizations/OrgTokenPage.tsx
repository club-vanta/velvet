import { useEffect, useId } from "react";
import { useParams } from "react-router-dom";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { fillPlaceholders, useLanguage } from "@/lib/i18n";
import {
  ApiTokensForbiddenError,
  useApiTokenCatalog,
  useApiTokens,
  useCreateApiToken,
  useUpdateApiToken,
} from "./api/useApiTokens";
import { ApiTokenSecretDialog } from "./components/ApiTokenSecretDialog";
import { DiscardChangesDialog } from "./components/DiscardChangesDialog";
import { OrgItemNotFound } from "./components/OrgItemNotFound";
import { SubPageHeader } from "./components/SubPageHeader";
import { TokenActions } from "./components/TokenActions";
import { TokenPermissionGrid } from "./components/TokenPermissionGrid";
import { TokenRestrictions } from "./components/TokenRestrictions";
import { TokenTemplateSelect } from "./components/TokenTemplateSelect";
import { TokenWarnings } from "./components/TokenWarnings";
import { UnsavedChangesBar } from "./components/UnsavedChangesBar";
import { useTokenDraft } from "./hooks/useTokenDraft";

/**
 * /organizations/:orgId/tokens/new and /tokens/:tokenId. Keyed by the token
 * id (or "new"), so a draft never carries over to another token.
 * Only who has `api_tokens:manage` (`canManage`) may open it.
 */
export function OrgTokenPage({
  orgId,
  canManage,
}: {
  orgId: string;
  canManage: boolean;
}) {
  const { tokenId } = useParams<{ tokenId: string }>();
  return (
    <OrgToken
      key={tokenId ?? "new"}
      orgId={orgId}
      tokenId={tokenId}
      canManage={canManage}
    />
  );
}

/**
 * One token as a single form, saved with the floating bar. A new token shows
 * its secret once, then its own screen. Leaving with unsaved changes asks.
 */
function OrgToken({
  orgId,
  tokenId,
  canManage,
}: {
  orgId: string;
  /** None on a new token. */
  tokenId: string | undefined;
  canManage: boolean;
}) {
  const { t } = useLanguage();
  // The list holds the token: there is no GET for one.
  const tokensQ = useApiTokens(orgId, { enabled: canManage });
  const catalogQ = useApiTokenCatalog(orgId, { enabled: canManage });
  const create = useCreateApiToken(orgId);
  const update = useUpdateApiToken(orgId);
  const token = tokenId
    ? tokensQ.data?.find((x) => x.id === tokenId)
    : undefined;
  const catalog = catalogQ.data;
  const created = create.data;
  const draft = useTokenDraft({
    mode: tokenId ? "edit" : "new",
    token,
    catalog,
    // The secret is showing: closing it leaves to the token on purpose.
    guard: !created,
  });
  const nameId = useId();
  const reasonId = useId();
  const nameErrorId = useId();
  const listPath = `/organizations/${orgId}/tokens`;

  // A 403 can still come if the role changed since the session loaded.
  const forbidden =
    !canManage ||
    tokensQ.error instanceof ApiTokensForbiddenError ||
    catalogQ.error instanceof ApiTokensForbiddenError;
  // A refetch that fails keeps the cached data: the form stays, under the error.
  const errored = tokensQ.isError || catalogQ.isError;
  const failed =
    (tokensQ.isError && !tokensQ.data) || (catalogQ.isError && !catalogQ.data);
  const loading = tokensQ.isLoading || catalogQ.isLoading;
  // Only once the list arrived without it: never while it loads.
  const notFound = !!tokenId && tokensQ.isSuccess && !token;
  const showForm = !forbidden && !failed && !loading && !notFound;
  // After a create the bar goes away while the secret shows.
  const showBar = showForm && draft.dirty && !created;
  const blocker = draft.saveBlocker;
  // Said under the field too, once the viewer has started on the token.
  const nameMissing = showBar && blocker?.message === "tokenNameRequired";

  // A create that resolves while the discard dialog asks keeps the viewer here.
  const { blocker: leaveBlocker } = draft;
  useEffect(() => {
    if (created && leaveBlocker.state === "blocked") leaveBlocker.reset();
  }, [created, leaveBlocker]);

  function onSave() {
    if (blocker) return;
    if (token)
      update.mutate(
        { tokenId: token.id, body: draft.updateBody() },
        { onSuccess: draft.saved },
      );
    else create.mutate(draft.createBody());
  }

  function retry() {
    if (tokensQ.isError) void tokensQ.refetch();
    if (catalogQ.isError) void catalogQ.refetch();
  }

  return (
    <div className="space-y-6">
      <SubPageHeader
        title={
          tokenId ? (token?.name ?? t("apiTokens")) : t("newApiTokenTitle")
        }
        backTo={listPath}
        backLabel={t("backToApiTokens")}
      />

      {forbidden ? (
        <p
          className="text-sm text-muted-foreground"
          data-cy="api-tokens-forbidden"
        >
          {t("apiTokensForbidden")}
        </p>
      ) : errored ? (
        <Alert variant="destructive" data-cy="api-token-error">
          <AlertDescription className="flex items-center justify-between">
            {tokensQ.isError
              ? t("failedLoadApiTokens")
              : t("failedLoadTokenCatalog")}
            {/* A query with data keeps its error while it refetches: no second click. */}
            <Button
              variant="ghost"
              size="sm"
              onClick={retry}
              disabled={tokensQ.isFetching || catalogQ.isFetching}
              data-cy="api-token-retry"
            >
              {t("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      ) : loading ? (
        <div className="space-y-2" data-cy="api-token-loading">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : notFound ? (
        <OrgItemNotFound
          text={t("apiTokenNotFound")}
          backTo={listPath}
          backLabel={t("backToApiTokens")}
        />
      ) : null}

      {showForm && catalog && draft.ready && (
        <div className="space-y-8">
          <div className="space-y-1">
            <label htmlFor={nameId} className="text-sm font-medium">
              {t("name")}
            </label>
            <Input
              id={nameId}
              value={draft.form.name}
              maxLength={100}
              onChange={(e) => draft.patch({ name: e.target.value })}
              aria-invalid={nameMissing || undefined}
              aria-describedby={nameMissing ? nameErrorId : undefined}
              data-cy="api-token-name-input"
            />
            {nameMissing && (
              <p
                id={nameErrorId}
                className="text-xs text-destructive"
                data-cy="api-token-name-error"
              >
                {t("tokenNameRequired")}
              </p>
            )}
          </div>

          <section className="space-y-4" aria-labelledby={`${nameId}-perms`}>
            <h2 id={`${nameId}-perms`} className="text-lg font-semibold">
              {t("tokenPermissionsHeading")}
            </h2>
            {!tokenId && (
              <TokenTemplateSelect
                templates={catalog.templates}
                value={draft.templateKey}
                form={draft.form}
                onPick={draft.pickTemplate}
              />
            )}
            <TokenPermissionGrid
              catalog={catalog.permissions}
              permissions={draft.form.permissions}
              onChange={(permissions) => draft.patch({ permissions })}
            />
          </section>

          <section className="space-y-4" aria-labelledby={`${nameId}-limits`}>
            <h2 id={`${nameId}-limits`} className="text-lg font-semibold">
              {t("tokenRestrictionsHeading")}
            </h2>
            <TokenRestrictions
              form={draft.form}
              problems={draft.problems}
              maxIpEntries={catalog.limits.max_ip_entries}
              template={draft.template}
              onChange={draft.patch}
            />
          </section>

          <TokenWarnings warnings={draft.warnings} />
          {token && (
            <TokenActions
              orgId={orgId}
              token={token}
              onDeleted={() => draft.leave(listPath)}
            />
          )}
        </div>
      )}

      {/* Mounted before it has text, so screen readers announce the change. */}
      <p role="status" className="sr-only" data-cy="token-unsaved-status">
        {showBar ? t("tokenUnsaved") : ""}
      </p>
      {showBar && (
        <UnsavedChangesBar
          saving={create.isPending || update.isPending}
          onSave={onSave}
          onDiscard={draft.discard}
          label={t("tokenUnsaved")}
          cyPrefix="token"
          blockedReason={
            blocker
              ? {
                  id: reasonId,
                  text: fillPlaceholders(t(blocker.message), blocker.values),
                }
              : undefined
          }
        />
      )}

      {created && (
        <ApiTokenSecretDialog
          token={created}
          onClose={() =>
            draft.leave(`${listPath}/${created.id}`, { replace: true })
          }
        />
      )}
      {draft.blocker.state === "blocked" && !created && (
        <DiscardChangesDialog
          title={t("tokenDiscardTitle")}
          onKeepEditing={() => draft.blocker.reset?.()}
          onDiscard={() => {
            draft.discard();
            draft.blocker.proceed?.();
          }}
          // Leaving now would lose the secret the create returns.
          pending={create.isPending}
          data-cy="token-discard-dialog"
        />
      )}
    </div>
  );
}
