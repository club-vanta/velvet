import { useId, useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { components } from "@/api/types";
import { fillPlaceholders, useLanguage, type TranslationKey } from "@/lib/i18n";
import {
  useApiTokenCatalog,
  useCreateApiToken,
  useUpdateApiToken,
} from "../api/useApiTokens";
import {
  EMPTY_TOKEN_FORM,
  createBody,
  formFromTemplate,
  formFromToken,
  formProblems,
  updateBody,
  type TokenForm,
} from "../lib/tokenForm";
import { TOKEN_TEMPLATE_TEXT, type TemplateText } from "../lib/tokenText";
import { ApiTokenSecretDialog } from "./ApiTokenSecretDialog";
import { TokenPermissionGrid } from "./TokenPermissionGrid";
import { TokenRestrictionsStep } from "./TokenRestrictionsStep";
import { TokenStartStep } from "./TokenStartStep";
import { TokenSummaryStep } from "./TokenSummaryStep";

type ApiToken = components["schemas"]["ApiToken"];
type Step = "start" | "permissions" | "restrictions" | "summary";

const STEP_LABEL: Record<Step, TranslationKey> = {
  start: "tokenStepStart",
  permissions: "tokenStepPermissions",
  restrictions: "tokenStepRestrictions",
  summary: "tokenStepSummary",
};

/**
 * Creates a token in steps (starting point, permissions, restrictions,
 * summary) and shows its secret once, or edits one (the last three steps)
 * with a PATCH of only what changed (spec 14.2 and 14.3).
 */
export function ApiTokenDialog({
  orgId,
  token,
  onClose,
}: {
  orgId: string;
  /** The token to edit; none creates one. */
  token?: ApiToken;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const catalogQ = useApiTokenCatalog(orgId);
  const create = useCreateApiToken(orgId);
  const update = useUpdateApiToken(orgId);
  const [initial] = useState(() => (token ? formFromToken(token) : undefined));
  const steps: Step[] = token
    ? ["permissions", "restrictions", "summary"]
    : ["start", "permissions", "restrictions", "summary"];
  const [step, setStep] = useState<Step>(steps[0]);
  const [form, setForm] = useState<TokenForm>(initial ?? EMPTY_TOKEN_FORM);
  const [template, setTemplate] = useState<TemplateText | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const nameId = useId();
  const formId = useId();
  const reasonId = useId();

  if (create.data)
    return <ApiTokenSecretDialog token={create.data} onClose={onClose} />;

  const catalog = catalogQ.data;
  const now = new Date();
  const problems = catalog ? formProblems(form, catalog, { now, initial }) : [];
  const body = initial ? updateBody(initial, form) : null;
  const unchanged = body !== null && Object.keys(body).length === 0;
  const dirty = initial ? !unchanged : step !== "start";
  const index = steps.indexOf(step);
  const pending = create.isPending || update.isPending;
  const permissionsProblem = problems.find((p) => p.field === "permissions");
  // Why Next is off on the permissions step, for the text it points to.
  const reason: TranslationKey | null = !form.name.trim()
    ? "tokenNameRequired"
    : (permissionsProblem?.message ?? null);
  const blocked =
    (step === "permissions" && reason !== null) ||
    (step === "restrictions" && problems.length > 0) ||
    (step === "summary" && (problems.length > 0 || unchanged || pending));

  const patch = (next: Partial<TokenForm>) =>
    setForm((f) => ({ ...f, ...next }));
  // Not while creating: the secret would come back to a closed dialog.
  const requestClose = () => {
    if (create.isPending) return;
    if (dirty) setConfirmDiscard(true);
    else onClose();
  };

  function next() {
    if (blocked) return;
    if (step !== "summary") return setStep(steps[index + 1]);
    if (token && body)
      update.mutate({ tokenId: token.id, body }, { onSuccess: onClose });
    else create.mutate(createBody(form));
  }

  function pickTemplate(
    picked: components["schemas"]["ApiTokenTemplate"] | null,
  ) {
    const text = picked ? TOKEN_TEMPLATE_TEXT[picked.key] : undefined;
    setTemplate(text ?? null);
    if (picked && catalog)
      setForm(
        formFromTemplate(picked.permissions, catalog, {
          name: text ? t(text.label) : picked.key,
          expiresInDays: text?.expiresInDays,
          now,
        }),
      );
    else setForm(EMPTY_TOKEN_FORM);
    setStep("permissions");
  }

  return (
    <>
      <Dialog open onOpenChange={(o) => !o && requestClose()}>
        <DialogContent
          className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"
          data-cy="api-token-dialog"
        >
          <DialogHeader>
            <DialogTitle>
              {token
                ? fillPlaceholders(t("editApiTokenTitle"), [token.name])
                : t("newApiTokenTitle")}
            </DialogTitle>
            <DialogDescription aria-live="polite" data-cy="api-token-step">
              {fillPlaceholders(t("tokenStepOf"), [
                String(index + 1),
                String(steps.length),
              ])}
              {" · "}
              {t(STEP_LABEL[step])}
            </DialogDescription>
          </DialogHeader>

          {catalogQ.isPending && (
            <div className="space-y-2" data-cy="api-token-catalog-loading">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          )}
          {catalogQ.isError && (
            <Alert variant="destructive" data-cy="api-token-catalog-error">
              <AlertDescription className="flex items-center justify-between">
                {t("failedLoadTokenCatalog")}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => catalogQ.refetch()}
                >
                  {t("retry")}
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {catalog && (
            <form
              id={formId}
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                next();
              }}
            >
              {step === "start" && (
                <TokenStartStep
                  templates={catalog.templates}
                  onPick={pickTemplate}
                />
              )}
              {step === "permissions" && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label htmlFor={nameId} className="text-sm font-medium">
                      {t("name")}
                    </label>
                    <Input
                      id={nameId}
                      value={form.name}
                      maxLength={100}
                      onChange={(e) => patch({ name: e.target.value })}
                      data-cy="api-token-name-input"
                    />
                  </div>
                  <TokenPermissionGrid
                    catalog={catalog.permissions}
                    permissions={form.permissions}
                    onChange={(permissions) => patch({ permissions })}
                  />
                </div>
              )}
              {step === "restrictions" && (
                <TokenRestrictionsStep
                  form={form}
                  problems={problems}
                  maxIpEntries={catalog.limits.max_ip_entries}
                  template={template}
                  onChange={patch}
                />
              )}
              {step === "summary" && (
                <TokenSummaryStep
                  form={form}
                  catalog={catalog.permissions}
                  initial={initial}
                />
              )}
            </form>
          )}

          <DialogFooter className="items-center">
            {step === "permissions" && reason && (
              <p
                id={reasonId}
                className="mr-auto text-xs text-muted-foreground"
                data-cy="api-token-blocked"
              >
                {t(reason)}
              </p>
            )}
            {step === "summary" && unchanged && (
              <p
                className="mr-auto text-xs text-muted-foreground"
                data-cy="api-token-unchanged"
              >
                {t("tokenNoChanges")}
              </p>
            )}
            {index > 0 ? (
              <Button
                variant="ghost"
                onClick={() => setStep(steps[index - 1])}
                data-cy="api-token-back"
              >
                {t("tokenBack")}
              </Button>
            ) : (
              <Button variant="ghost" onClick={requestClose}>
                {t("cancel")}
              </Button>
            )}
            {step !== "start" && catalog && (
              <Button
                type="submit"
                form={formId}
                disabled={blocked}
                aria-describedby={
                  step === "permissions" && reason ? reasonId : undefined
                }
                data-cy={
                  step === "summary" ? "api-token-submit" : "api-token-next"
                }
              >
                {step !== "summary"
                  ? t("tokenNext")
                  : pending
                    ? token
                      ? t("tokenSaving")
                      : t("creating")
                    : token
                      ? t("tokenSave")
                      : t("tokenCreate")}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {confirmDiscard && (
        <ConfirmDialog
          title={t("tokenDiscardTitle")}
          description={t("roleDiscardBody")}
          confirmLabel={t("roleDiscard")}
          cancelLabel={t("roleKeepEditing")}
          destructive
          isPending={false}
          onConfirm={onClose}
          onClose={() => setConfirmDiscard(false)}
          data-cy="api-token-discard-dialog"
        />
      )}
    </>
  );
}
