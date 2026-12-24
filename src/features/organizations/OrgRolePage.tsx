import { useState } from "react";
import { useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useOrgRoles, useUpdateOrgRolePermissions } from "./api/useOrgRoles";
import { CreateRoleDialog } from "./components/CreateRoleDialog";
import { DeleteRoleDialog } from "./components/DeleteRoleDialog";
import { DiscardChangesDialog } from "./components/DiscardChangesDialog";
import { OrgItemNotFound } from "./components/OrgItemNotFound";
import { RoleDetail } from "./components/RoleDetail";
import { RoleList } from "./components/RoleList";
import { RolesLoadState } from "./components/RolesLoadState";
import { SubPageHeader } from "./components/SubPageHeader";
import { UnsavedChangesBar } from "./components/UnsavedChangesBar";
import { useRoleDraft } from "./hooks/useRoleDraft";
import { inCatalogOrder } from "./lib/rolePermissions";

type OpenDialog =
  | { kind: "create" }
  | { kind: "delete" }
  /** Unsaved changes stand in the way of a new role. */
  | { kind: "discardThenCreate" };

/**
 * /organizations/:orgId/roles/:roleId. Keyed by the role id: on desktop the
 * list stays at the left and opening another role reuses the route, so a
 * draft the viewer discarded must not survive into the next role.
 */
export function OrgRolePage({ orgId }: { orgId: string }) {
  const { roleId = "" } = useParams<{ roleId: string }>();
  return <OrgRole key={roleId} orgId={orgId} roleId={roleId} />;
}

/**
 * One role and its permissions. Switches change a draft; nothing is saved
 * until Save, and leaving with unsaved changes asks first.
 */
function OrgRole({ orgId, roleId }: { orgId: string; roleId: string }) {
  const { t } = useLanguage();
  const rolesQ = useOrgRoles(orgId);
  const save = useUpdateOrgRolePermissions(orgId);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const roles = rolesQ.data?.roles ?? [];
  const catalog = rolesQ.data?.permissions ?? [];
  const role = roles.find((r) => r.id === roleId);
  const draft = useRoleDraft(role, catalog);
  const listPath = `/organizations/${orgId}/roles`;
  const close = () => setDialog(null);
  const discardTitle = (name: string) =>
    t("roleDiscardTitle").replace("{0}", name);

  function onSave() {
    if (!role) return;
    save.mutate(
      {
        roleId: role.id,
        permissions: inCatalogOrder(draft.permissions, catalog),
      },
      { onSuccess: draft.discard },
    );
  }

  return (
    <div className={cn("space-y-6", draft.dirty && "pb-24")}>
      <SubPageHeader
        title={role?.name ?? t("roles")}
        backTo={listPath}
        backLabel={t("backToRoles")}
      />
      <RolesLoadState
        isLoading={rolesQ.isLoading}
        isError={rolesQ.isError}
        onRetry={() => rolesQ.refetch()}
      />
      {/* Only once the list arrived without it: never while it loads. */}
      {rolesQ.isSuccess && !role && (
        <OrgItemNotFound
          text={t("roleNotFound")}
          backTo={listPath}
          backLabel={t("backToRoles")}
        />
      )}

      {role && (
        <div className="md:grid md:grid-cols-[13rem_1fr] md:gap-6">
          {/* Phones show only the role: the list is one step back. */}
          <div className="hidden space-y-3 md:block">
            <Button
              size="sm"
              data-cy="role-new"
              onClick={() =>
                setDialog({
                  kind: draft.dirty ? "discardThenCreate" : "create",
                })
              }
            >
              {t("newRole")}
            </Button>
            <RoleList orgId={orgId} roles={roles} selectedId={role.id} />
          </div>
          <RoleDetail
            role={role}
            catalog={catalog}
            granted={draft.permissions}
            note={draft.note}
            saving={save.isPending}
            onToggle={draft.toggle}
            onDelete={() => setDialog({ kind: "delete" })}
          />
        </div>
      )}

      {/* Mounted before it has text, so screen readers announce the change. */}
      <p role="status" className="sr-only" data-cy="role-unsaved-status">
        {draft.dirty ? t("roleUnsaved") : ""}
      </p>
      {draft.dirty && (
        <UnsavedChangesBar
          saving={save.isPending}
          onSave={onSave}
          onDiscard={draft.discard}
        />
      )}

      {dialog?.kind === "create" && (
        <CreateRoleDialog
          orgId={orgId}
          onClose={close}
          onCreated={(created) => draft.leave(`${listPath}/${created.id}`)}
        />
      )}
      {dialog?.kind === "delete" && role && (
        <DeleteRoleDialog
          orgId={orgId}
          role={role}
          onClose={close}
          onDeleted={() => draft.leave(listPath)}
        />
      )}
      {dialog?.kind === "discardThenCreate" && role && (
        <DiscardChangesDialog
          title={discardTitle(role.name)}
          onKeepEditing={close}
          onDiscard={() => {
            draft.discard();
            setDialog({ kind: "create" });
          }}
          data-cy="role-discard-dialog"
        />
      )}
      {draft.blocker.state === "blocked" && role && (
        <DiscardChangesDialog
          title={discardTitle(role.name)}
          onKeepEditing={() => draft.blocker.reset?.()}
          onDiscard={() => {
            draft.discard();
            draft.blocker.proceed?.();
          }}
          data-cy="role-discard-dialog"
        />
      )}
    </div>
  );
}
