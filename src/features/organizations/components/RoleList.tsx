import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { RoleMemberCount } from "./RoleMemberCount";

type OrgRole = components["schemas"]["OrgRolePublic"];

/** The org's roles as a list to pick from (desktop). */
export function RoleList({
  roles,
  selectedId,
  onSelect,
  className,
}: {
  roles: readonly OrgRole[];
  selectedId: string | undefined;
  onSelect: (roleId: string) => void;
  className?: string;
}) {
  const { t } = useLanguage();
  return (
    <div role="group" aria-label={t("roles")} className={className}>
      <ul className="space-y-1" data-cy="role-list">
        {roles.map((role) => {
          const selected = role.id === selectedId;
          return (
            <li key={role.id}>
              <button
                type="button"
                aria-current={selected ? "true" : undefined}
                data-cy={`role-list-item-${role.id}`}
                onClick={() => onSelect(role.id)}
                className={cn(
                  "w-full rounded-md px-3 py-2 text-left text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  selected
                    ? "bg-secondary font-medium text-foreground"
                    : "text-muted-foreground hover:bg-secondary/50",
                )}
              >
                <span className="block truncate">{role.name}</span>
                <RoleMemberCount count={role.member_count} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
