import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { components } from "@/api/types";

type OrgRole = components["schemas"]["OrgRolePublic"];

/**
 * An org member's role, one of the org's roles (GET roles). The trigger shows
 * `valueName` until the roles arrive, so a member's row never shows an id.
 */
export function OrgRoleSelect({
  roles,
  value,
  valueName,
  onChange,
  disabled,
  className,
  placeholder,
  ...triggerProps
}: {
  roles: readonly OrgRole[];
  /** The chosen role's id. */
  value: string | null;
  /** Its name, known before the roles load (a member's `role_name`). */
  valueName?: string;
  onChange: (roleId: string) => void;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "data-cy"?: string;
}) {
  const name = roles.find((r) => r.id === value)?.name ?? valueName;
  return (
    <Select
      value={value}
      onValueChange={(id) => typeof id === "string" && onChange(id)}
      disabled={disabled}
    >
      <SelectTrigger className={className} {...triggerProps}>
        <SelectValue
          placeholder={placeholder}
          data-cy={
            triggerProps["data-cy"] && `${triggerProps["data-cy"]}-value`
          }
        >
          {name}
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
  );
}
