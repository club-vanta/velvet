import { useState } from "react";
import type { components } from "@/api/types";
import { useLanguage, type TranslationKey } from "@/lib/i18n";
import {
  EMPTY_TOKEN_FORM,
  applyTemplate,
  createBody,
  formFromToken,
  formProblems,
  tokenWarnings,
  updateBody,
  type TokenForm,
} from "../lib/tokenForm";
import { TOKEN_TEMPLATE_TEXT, type TemplateText } from "../lib/tokenText";
import { useLeaveGuard } from "./useLeaveGuard";

type ApiToken = components["schemas"]["ApiToken"];
type ApiTokenTemplate = components["schemas"]["ApiTokenTemplate"];
type Catalog = components["schemas"]["ApiTokenCatalog"];

const NEW = "new";

/** The form of one token, and the saved form it is compared with. */
interface Draft {
  /** The token id, or `NEW`: another id starts a new draft. */
  key: string;
  initial: TokenForm;
  form: TokenForm;
  template: TemplateText | null;
}

const fresh = (key: string, initial: TokenForm): Draft => ({
  key,
  initial,
  form: initial,
  template: null,
});

/**
 * The unsaved form of a new token, or of `token` in an edit, with what the
 * backend would refuse (`problems`, `saveBlocker`) and the request bodies.
 * An edit starts from the token once per id: a refetch of the same token
 * keeps the changes.
 * While it differs from the saved one, `useLeaveGuard` asks before leaving.
 */
export function useTokenDraft({
  mode,
  token,
  catalog,
}: {
  mode: "new" | "edit";
  token: ApiToken | undefined;
  catalog: Catalog | undefined;
}) {
  const { t } = useLanguage();
  const key = mode === "new" ? NEW : token?.id;
  const [stored, setStored] = useState<Draft | null>(null);
  // The first render with a token (or another one) starts its draft.
  let draft: Draft | null = stored?.key === key ? stored : null;
  if (key !== undefined && !draft) {
    draft = fresh(key, token ? formFromToken(token) : EMPTY_TOKEN_FORM);
    setStored(draft);
  }

  const ready = draft !== null && catalog !== undefined;
  const form = draft?.form ?? EMPTY_TOKEN_FORM;
  const initial = draft?.initial ?? EMPTY_TOKEN_FORM;
  // A new token is checked whole: `formProblems` skips a rename-only edit.
  const checkedAgainst = mode === "edit" ? initial : undefined;
  const problems = catalog
    ? formProblems(form, catalog, { now: new Date(), initial: checkedAgainst })
    : [];
  const warnings = catalog
    ? tokenWarnings(form, catalog.permissions, checkedAgainst)
    : [];
  const dirty = Object.keys(updateBody(initial, form)).length > 0;
  const saveBlocker: TranslationKey | null = !form.name.trim()
    ? "tokenNameRequired"
    : (problems[0]?.message ?? null);

  const { blocker, leave } = useLeaveGuard(dirty);

  function change(next: (d: Draft) => Draft) {
    setStored((d) => (d ? next(d) : d));
  }

  function patch(p: Partial<TokenForm>) {
    change((d) => ({ ...d, form: { ...d.form, ...p } }));
  }

  function pickTemplate(picked: ApiTokenTemplate) {
    if (!catalog) return;
    const text = TOKEN_TEMPLATE_TEXT[picked.key] ?? null;
    const now = new Date();
    change((d) => ({
      ...d,
      template: text,
      form: applyTemplate(d.form, picked.permissions, catalog, {
        name: text ? t(text.label) : picked.key,
        expiresInDays: text?.expiresInDays,
        now,
      }),
    }));
  }

  /**
   * Edit mode only: after a successful PATCH the returned token is the new saved form.
   * After a create the screen calls `leave` instead.
   */
  function saved(updated: ApiToken) {
    setStored(fresh(updated.id, formFromToken(updated)));
  }

  function discard() {
    change((d) => fresh(d.key, d.initial));
  }

  return {
    ready,
    form,
    patch,
    pickTemplate,
    template: draft?.template ?? null,
    dirty,
    problems,
    saveBlocker,
    warnings,
    createBody: () => createBody(form),
    updateBody: () => updateBody(initial, form),
    saved,
    discard,
    leave,
    blocker,
  };
}
