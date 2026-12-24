import { Alert, AlertDescription } from "@/components/ui/alert";
import { fillPlaceholders, useLanguage } from "@/lib/i18n";
import type { FormProblem, TokenForm } from "../lib/tokenForm";
import type { TemplateText } from "../lib/tokenText";
import { IpListField } from "./IpListField";
import { TokenDateTimeField } from "./TokenDateTimeField";

/** Step 3: the IP filter and the validity window, with the template's suggestions. */
export function TokenRestrictionsStep({
  form,
  problems,
  maxIpEntries,
  template,
  onChange,
}: {
  form: TokenForm;
  problems: readonly FormProblem[];
  maxIpEntries: number;
  /** The template the form started from, for its suggestions. */
  template: TemplateText | null;
  onChange: (patch: Partial<TokenForm>) => void;
}) {
  const { t } = useLanguage();
  const problemOf = (field: FormProblem["field"]) => {
    const problem = problems.find((p) => p.field === field);
    return problem
      ? fillPlaceholders(t(problem.message), problem.values)
      : null;
  };
  const forSite = form.permissions.includes("registrations:create");

  return (
    <div className="space-y-5">
      {template?.suggestFixedIp && (
        <p className="text-xs text-muted-foreground" data-cy="token-suggest-ip">
          {t("tokenTplFixedIpSuggestion")}
        </p>
      )}
      {forSite && (
        <Alert data-cy="token-worker-note">
          <AlertDescription>{t("tokenIpWorkerNote")}</AlertDescription>
        </Alert>
      )}
      <IpListField
        label={t("tokenIpAllow")}
        hint={t("tokenIpAllowHint")}
        values={form.ipIn}
        max={maxIpEntries}
        onChange={(ipIn) => onChange({ ipIn })}
        data-cy="token-ip-in"
      />
      <IpListField
        label={t("tokenIpBlock")}
        hint={t("tokenIpBlockHint")}
        values={form.ipNotIn}
        max={maxIpEntries}
        onChange={(ipNotIn) => onChange({ ipNotIn })}
        data-cy="token-ip-not-in"
      />
      <TokenDateTimeField
        label={t("tokenValidFrom")}
        noTimeHint={t("tokenNoTimeFrom")}
        value={form.notBefore}
        error={problemOf("notBefore")}
        onChange={(notBefore) => onChange({ notBefore })}
        data-cy="token-not-before"
      />
      <TokenDateTimeField
        label={t("tokenExpires")}
        noTimeHint={t("tokenNoTimeUntil")}
        value={form.expires}
        error={problemOf("expires")}
        onChange={(expires) => onChange({ expires })}
        data-cy="token-expires"
      />
      {template?.expiresInDays && (
        <p
          className="text-xs text-muted-foreground"
          data-cy="token-suggest-expiry"
        >
          {fillPlaceholders(t("tokenTplExpiresSuggestion"), [
            String(template.expiresInDays),
          ])}
        </p>
      )}
    </div>
  );
}
