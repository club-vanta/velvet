import { Link } from "react-router-dom";
import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { RoleMemberCount } from "./RoleMemberCount";

type OrgRole = components["schemas"]["OrgRolePublic"];

/** The org's roles, each a link to its screen. `selectedId` is the open one. */
export function RoleList({
  orgId,
  roles,
  selectedId,
  className,
}: {
  orgId: string;
  roles: readonly OrgRole[];
  selectedId?: string;
  className?: string;
}) {
  const { t } = useLanguage();
  return (
    <nav aria-label={t("roles")} className={className}>
      <ul className="space-y-1" data-cy="role-list">
        {roles.map((role) => {
          const selected = role.id === selectedId;
          return (
            <li key={role.id}>
              <Link
                to={`/organizations/${orgId}/roles/${role.id}`}
                aria-current={selected ? "page" : undefined}
                data-cy={`role-list-item-${role.id}`}
                className={cn(
                  "block rounded-md px-3 py-2 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  selected
                    ? "bg-secondary font-medium text-foreground"
                    : "text-muted-foreground hover:bg-secondary/50",
                )}
              >
                <span className="block truncate">{role.name}</span>
                <RoleMemberCount count={role.member_count} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
