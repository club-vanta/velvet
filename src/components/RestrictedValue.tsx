import { useLanguage } from "@/lib/i18n";

/**
 * Stands in for a contact field (phone, Instagram, Telegram) that the
 * backend hides from a role without the contact permission. It says the
 * field exists, not whether the guest has one.
 */
export function RestrictedValue() {
  const { t } = useLanguage();
  return (
    <span
      data-cy="restricted-value"
      className="text-xs text-muted-foreground italic"
      title={t("restrictedValueHint")}
    >
      {t("restrictedValue")}
      <span className="sr-only">: {t("restrictedValueHint")}</span>
    </span>
  );
}
