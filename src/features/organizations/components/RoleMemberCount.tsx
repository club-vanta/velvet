import { useLanguage } from "@/lib/i18n";

/** "3 members" under a role's name. */
export function RoleMemberCount({ count }: { count: number }) {
  const { t } = useLanguage();
  return (
    <span
      className="block text-xs text-muted-foreground"
      data-cy="role-member-count"
    >
      {count === 1
        ? t("roleMembersOne")
        : t("roleMembersMany").replace("{0}", String(count))}
    </span>
  );
}
