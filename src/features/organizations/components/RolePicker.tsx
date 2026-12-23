import { useId } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";

type OrgRole = components["schemas"]["OrgRolePublic"];

/** The org's roles as a menu (phones), above the chosen role's permissions. */
export function RolePicker({
  roles,
  selected,
  onSelect,
  className,
}: {
  roles: readonly OrgRole[];
  selected: OrgRole | undefined;
  onSelect: (roleId: string) => void;
  className?: string;
}) {
  const { t } = useLanguage();
  const labelId = useId();
  return (
    <div className={className}>
      <span id={labelId} className="sr-only">
        {t("roles")}
      </span>
      <Select
        value={selected?.id ?? null}
        onValueChange={(id) => typeof id === "string" && onSelect(id)}
      >
        <SelectTrigger
          className="w-full"
          aria-labelledby={labelId}
          data-cy="role-picker"
        >
          <SelectValue data-cy="role-picker-value">
            {selected?.name}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {roles.map((role) => (
            <SelectItem key={role.id} value={role.id}>
              {role.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
