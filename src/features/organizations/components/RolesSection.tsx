import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useOrgRoles, useUpdateOrgRolePermissions } from "../api/useOrgRoles";
import { useRoleDraft } from "../hooks/useRoleDraft";
import { inCatalogOrder } from "../lib/rolePermissions";
import { CreateRoleDialog } from "./CreateRoleDialog";
import { DeleteRoleDialog } from "./DeleteRoleDialog";
import { DiscardChangesDialog } from "./DiscardChangesDialog";
import { RoleDetail } from "./RoleDetail";
import { RoleList } from "./RoleList";
import { RolePicker } from "./RolePicker";
import { UnsavedChangesBar } from "./UnsavedChangesBar";

type OpenDialog =
  | { kind: "create" }
  | { kind: "delete" }
  /** Unsaved changes stand in the way of `next`: another role, or a new one. */
  | { kind: "discard"; next: { roleId: string } | "create" };

/**
 * The org's roles and their permissions, for who has `roles:manage`. A list
 * on the left and the chosen role on the right (desktop), or a menu above it
 * (phones). Switches change a draft; nothing is saved until Save.
 */
export function RolesSection({ orgId }: { orgId: string }) {
  const { t } = useLanguage();
  const rolesQ = useOrgRoles(orgId);
  const save = useUpdateOrgRolePermissions(orgId);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const roles = rolesQ.data?.roles ?? [];
  const catalog = rolesQ.data?.permissions ?? [];
  // A role deleted elsewhere falls back to the first one (Admin).
  const selected = roles.find((r) => r.id === selectedId) ?? roles[0];
  const draft = useRoleDraft(selected, catalog);
  const close = () => setDialog(null);

  function pick(roleId: string) {
    if (roleId === selected?.id) return;
    if (draft.dirty) setDialog({ kind: "discard", next: { roleId } });
    else {
      draft.discard();
      setSelectedId(roleId);
    }
  }

  function startCreate() {
    setDialog(
      draft.dirty ? { kind: "discard", next: "create" } : { kind: "create" },
    );
  }

  function onSave() {
    if (!selected) return;
    save.mutate(
      {
        roleId: selected.id,
        permissions: inCatalogOrder(draft.permissions, catalog),
      },
      { onSuccess: draft.discard },
    );
  }

  return (
    <section
      className={cn("space-y-4", draft.dirty && "pb-24")}
      data-cy="roles-section"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          {t("roles")}
        </h2>
        {rolesQ.isSuccess && (
          <Button size="sm" data-cy="role-new" onClick={startCreate}>
            {t("newRole")}
          </Button>
        )}
      </div>

      {rolesQ.isError && (
        <Alert variant="destructive" data-cy="roles-error">
          <AlertDescription className="flex items-center justify-between">
            {t("failedLoadRoles")}
            <Button variant="ghost" size="sm" onClick={() => rolesQ.refetch()}>
              {t("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {rolesQ.isLoading && (
        <div className="space-y-2" data-cy="roles-loading">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      )}

      {selected && (
        <div className="space-y-4 md:grid md:grid-cols-[13rem_1fr] md:gap-6 md:space-y-0">
          <RoleList
            roles={roles}
            selectedId={selected.id}
            onSelect={pick}
            className="hidden md:block"
          />
          <RolePicker
            roles={roles}
            selected={selected}
            onSelect={pick}
            className="md:hidden"
          />
          <RoleDetail
            role={selected}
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
          onCreated={(role) => {
            close();
            setSelectedId(role.id);
          }}
        />
      )}
      {dialog?.kind === "delete" && selected && (
        <DeleteRoleDialog
          orgId={orgId}
          role={selected}
          onClose={close}
          onDeleted={() => {
            close();
            draft.discard();
            setSelectedId(null);
          }}
        />
      )}
      {dialog?.kind === "discard" && selected && (
        <DiscardChangesDialog
          roleName={selected.name}
          onKeepEditing={close}
          onDiscard={() => {
            draft.discard();
            if (dialog.next === "create") setDialog({ kind: "create" });
            else {
              setSelectedId(dialog.next.roleId);
              close();
            }
          }}
        />
      )}
      {draft.blocker.state === "blocked" && selected && (
        <DiscardChangesDialog
          roleName={selected.name}
          onKeepEditing={() => draft.blocker.reset?.()}
          onDiscard={() => draft.blocker.proceed?.()}
        />
      )}
    </section>
  );
}
