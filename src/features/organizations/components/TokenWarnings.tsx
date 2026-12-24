import { TriangleAlert } from "lucide-react";
import { useLanguage, type TranslationKey } from "@/lib/i18n";

/** What the token can do that deserves a second look. None of it blocks Save. */
export function TokenWarnings({
  warnings,
}: {
  warnings: readonly TranslationKey[];
}) {
  const { t } = useLanguage();
  if (warnings.length === 0) return null;
  return (
    <ul className="space-y-1.5" data-cy="token-warnings">
      {warnings.map((w) => (
        <li
          key={w}
          className="flex items-start gap-2 rounded-md border border-amber-600/40 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:bg-amber-950/40 dark:text-amber-100"
          data-cy="token-warning"
        >
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {t(w)}
        </li>
      ))}
    </ul>
  );
}
