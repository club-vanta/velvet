import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";
import { useCreateOrgRole } from "../api/useOrgRoles";

type OrgRole = components["schemas"]["OrgRolePublic"];

/** The backend's limit on a role's name (after trimming). */
const MAX_NAME = 40;

/** Asks for a name and creates a role with no permissions. */
export function CreateRoleDialog({
  orgId,
  onCreated,
  onClose,
}: {
  orgId: string;
  onCreated: (role: OrgRole) => void;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const create = useCreateOrgRole(orgId);
  const nameId = useId();
  const trimmed = name.trim();

  function submit() {
    if (!trimmed || create.isPending) return;
    create.mutate(trimmed, { onSuccess: onCreated });
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm" data-cy="role-create-dialog">
        <DialogHeader>
          <DialogTitle>{t("newRole")}</DialogTitle>
          <DialogDescription>{t("roleNewHint")}</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-1 py-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label htmlFor={nameId} className="text-sm font-medium">
            {t("roleName")}
          </label>
          <Input
            id={nameId}
            value={name}
            maxLength={MAX_NAME}
            onChange={(e) => setName(e.target.value)}
            data-cy="role-create-name"
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
          />
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            data-cy="role-create-submit"
            onClick={submit}
            disabled={!trimmed || create.isPending}
          >
            {create.isPending ? t("creating") : t("create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
