import { useId, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";
import { templateWouldOverwrite, type TokenForm } from "../lib/tokenForm";
import { TOKEN_TEMPLATE_TEXT } from "../lib/tokenText";
import { DiscardChangesDialog } from "./DiscardChangesDialog";

type Template = components["schemas"]["ApiTokenTemplate"];

/**
 * A new token's starting point: a catalog template fills in its permissions
 * and expiry. When the form already has some, it asks before replacing them.
 */
export function TokenTemplateSelect({
  templates,
  value,
  form,
  onPick,
}: {
  templates: readonly Template[];
  /** The key of the template picked last. */
  value: string | null;
  form: TokenForm;
  onPick: (template: Template) => void;
}) {
  const { t } = useLanguage();
  const [pending, setPending] = useState<Template | null>(null);
  const labelId = useId();
  const hintId = useId();
  const labelOf = (key: string) => {
    const text = TOKEN_TEMPLATE_TEXT[key];
    return text ? t(text.label) : key;
  };
  const hint = value ? TOKEN_TEMPLATE_TEXT[value]?.hint : undefined;

  function choose(key: unknown) {
    const picked = templates.find((tpl) => tpl.key === key);
    if (!picked) return;
    if (templateWouldOverwrite(form)) setPending(picked);
    else onPick(picked);
  }

  return (
    <div className="space-y-1">
      <span id={labelId} className="text-sm font-medium">
        {t("tokenTemplate")}
      </span>
      <Select value={value} onValueChange={choose}>
        <SelectTrigger
          aria-labelledby={labelId}
          aria-describedby={hint ? hintId : undefined}
          className="w-full"
          data-cy="token-template"
        >
          <SelectValue
            placeholder={t("tokenTemplatePlaceholder")}
            data-cy="token-template-value"
          >
            {value && labelOf(value)}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {templates.map((tpl) => (
            <SelectItem
              key={tpl.key}
              value={tpl.key}
              data-cy={`token-template-${tpl.key}`}
            >
              {labelOf(tpl.key)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hint && (
        <p
          id={hintId}
          className="text-xs text-muted-foreground"
          data-cy="token-template-hint"
        >
          {t(hint)}
        </p>
      )}
      {pending && (
        <DiscardChangesDialog
          title={t("tokenDiscardTitle")}
          onDiscard={() => {
            onPick(pending);
            setPending(null);
          }}
          onKeepEditing={() => setPending(null)}
          data-cy="token-template-confirm"
        />
      )}
    </div>
  );
}
