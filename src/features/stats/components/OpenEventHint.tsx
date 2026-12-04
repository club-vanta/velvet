import { useLanguage } from "@/lib/i18n";

/** Says that a bar of a per-event chart opens its event. */
export function OpenEventHint() {
  const { t } = useLanguage();
  return (
    <p
      data-cy="stats-open-event-hint"
      className="text-xs text-muted-foreground"
    >
      {t("statsOpenEventHint")}
    </p>
  );
}
