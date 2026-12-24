import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";
import { useOrgRoles } from "./api/useOrgRoles";
import { CreateRoleDialog } from "./components/CreateRoleDialog";
import { RoleList } from "./components/RoleList";
import { RolesLoadState } from "./components/RolesLoadState";
import { SubPageHeader } from "./components/SubPageHeader";

/** /organizations/:orgId/roles: the org's roles, each opening its screen. */
export function OrgRolesPage({ orgId }: { orgId: string }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const rolesQ = useOrgRoles(orgId);
  const [creating, setCreating] = useState(false);
  const roles = rolesQ.data?.roles ?? [];

  return (
    <div className="space-y-6">
      <SubPageHeader
        title={t("roles")}
        backTo={`/organizations/${orgId}`}
        backLabel={t("backToOrgSettings")}
        action={
          rolesQ.isSuccess && (
            <Button
              size="sm"
              data-cy="role-new"
              onClick={() => setCreating(true)}
            >
              {t("newRole")}
            </Button>
          )
        }
      />
      <RolesLoadState
        isLoading={rolesQ.isLoading}
        isError={rolesQ.isError}
        onRetry={() => rolesQ.refetch()}
      />
      {rolesQ.isSuccess &&
        (roles.length > 0 ? (
          <RoleList orgId={orgId} roles={roles} />
        ) : (
          <p className="text-sm text-muted-foreground" data-cy="roles-empty">
            {t("rolesEmpty")}
          </p>
        ))}
      {creating && (
        <CreateRoleDialog
          orgId={orgId}
          onClose={() => setCreating(false)}
          onCreated={(role) =>
            navigate(`/organizations/${orgId}/roles/${role.id}`)
          }
        />
      )}
    </div>
  );
}
