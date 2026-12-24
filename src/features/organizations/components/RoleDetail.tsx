import { useId } from "react";
import { Button } from "@/components/ui/button";
import type { components } from "@/api/types";
import type { OrgPermission } from "@/domain/session";
import { useLanguage } from "@/lib/i18n";
import type { DependencyNote } from "../hooks/useRoleDraft";
import { groupCatalog } from "../lib/rolePermissions";
import { PermissionGroup } from "./PermissionGroup";
import { RoleMemberCount } from "./RoleMemberCount";

type OrgRole = components["schemas"]["OrgRolePublic"];
type PermissionInfo = components["schemas"]["OrgPermissionInfo"];

/**
 * The chosen role: its name, member count, delete button and its permissions
 * by group. What may change comes from the role's `editable` and `deletable`.
 */
export function RoleDetail({
  role,
  catalog,
  granted,
  note,
  saving,
  onToggle,
  onDelete,
}: {
  role: OrgRole;
  catalog: readonly PermissionInfo[];
  granted: ReadonlySet<OrgPermission>;
  note: DependencyNote | null;
  saving: boolean;
  onToggle: (key: OrgPermission, on: boolean) => void;
  onDelete: () => void;
}) {
  const { t } = useLanguage();
  const reasonId = useId();
  const isAdmin = role.system_key === "ADMIN";
  const hasMembers = role.member_count > 0;

  return (
    <div className="min-w-0 space-y-4" data-cy="role-detail">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3
            className="text-lg font-semibold break-words"
            data-cy="role-detail-name"
          >
            {role.name}
          </h3>
          <RoleMemberCount count={role.member_count} />
        </div>
        {role.deletable && (
          <div className="flex flex-col items-end gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              disabled={hasMembers}
              aria-describedby={hasMembers ? reasonId : undefined}
              onClick={onDelete}
              data-cy="role-delete"
            >
              {t("deleteRole")}
            </Button>
            {/* Visible too: a disabled button cannot take focus. */}
            {hasMembers && (
              <p
                id={reasonId}
                className="text-xs text-muted-foreground"
                data-cy="role-delete-reason"
              >
                {role.member_count === 1
                  ? t("roleReassignOne")
                  : t("roleReassignMany").replace(
                      "{0}",
                      String(role.member_count),
                    )}
              </p>
            )}
          </div>
        )}
      </div>

      {isAdmin && (
        <p className="text-sm text-muted-foreground" data-cy="role-admin-note">
          {t("roleAdminHasAll")}
        </p>
      )}

      <div
        className="space-y-5"
        aria-label={t("rolePermissionsOf").replace("{0}", role.name)}
        role="group"
      >
        {groupCatalog(catalog).map(({ group, permissions }) => (
          <PermissionGroup
            key={group}
            group={group}
            permissions={permissions}
            granted={granted}
            isAdmin={isAdmin}
            disabled={saving || !role.editable}
            note={note}
            onToggle={onToggle}
          />
        ))}
      </div>
    </div>
  );
}
