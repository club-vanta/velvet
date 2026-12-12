import { useLanguage } from "@/lib/i18n";

/**
 * Stands in for a contact field (phone, Instagram) that the backend hides
 * from staff. It says the field exists, not whether the guest has one.
 */
export function AdminOnlyValue() {
  const { t } = useLanguage();
  return (
    <span data-cy="admin-only" className="text-xs text-muted-foreground italic">
      {t("onlyVisibleToAdmins")}
    </span>
  );
}
