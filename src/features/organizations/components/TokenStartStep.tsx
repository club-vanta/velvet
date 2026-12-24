import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";
import { TOKEN_TEMPLATE_TEXT } from "../lib/tokenText";
import { TokenPermissionChips } from "./TokenPermissionChips";

type Template = components["schemas"]["ApiTokenTemplate"];

const CARD =
  "w-full rounded-lg border p-3 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Step 1 of a new token: a template from the catalog, or a blank grid. */
export function TokenStartStep({
  templates,
  onPick,
}: {
  templates: readonly Template[];
  /** `null` starts from scratch. */
  onPick: (template: Template | null) => void;
}) {
  const { t } = useLanguage();
  return (
    <ul className="grid gap-2 sm:grid-cols-2" data-cy="token-templates">
      {templates.map((template) => {
        const text = TOKEN_TEMPLATE_TEXT[template.key];
        return (
          <li key={template.key}>
            <button
              type="button"
              className={CARD}
              data-cy={`token-template-${template.key}`}
              onClick={() => onPick(template)}
            >
              <span className="block font-medium">
                {text ? t(text.label) : template.key}
              </span>
              {text && (
                <span className="mb-2 block text-xs text-muted-foreground">
                  {t(text.hint)}
                </span>
              )}
              <TokenPermissionChips permissions={template.permissions} />
            </button>
          </li>
        );
      })}
      <li>
        <button
          type="button"
          className={CARD}
          data-cy="token-template-scratch"
          onClick={() => onPick(null)}
        >
          <span className="block font-medium">{t("tokenTplFromScratch")}</span>
          <span className="block text-xs text-muted-foreground">
            {t("tokenTplFromScratchHint")}
          </span>
        </button>
      </li>
    </ul>
  );
}
