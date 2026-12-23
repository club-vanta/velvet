import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";

type OrgRole = components["schemas"]["OrgRole"];

const isOrgRole = (value: unknown): value is OrgRole =>
  value === "STAFF" || value === "ADMIN";

/** An org member's role: staff work the door, admins also manage the org. */
export function OrgRoleSelect({
  value,
  onChange,
  disabled,
  className,
  placeholder,
  ...triggerProps
}: {
  value: OrgRole;
  onChange: (role: OrgRole) => void;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "data-cy"?: string;
}) {
  const { t } = useLanguage();
  return (
    <Select
      value={value}
      onValueChange={(role) => isOrgRole(role) && onChange(role)}
      disabled={disabled}
    >
      <SelectTrigger className={className} {...triggerProps}>
        <SelectValue
          placeholder={placeholder}
          data-cy={
            triggerProps["data-cy"] && `${triggerProps["data-cy"]}-value`
          }
        />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="STAFF">{t("roleStaff")}</SelectItem>
        <SelectItem value="ADMIN">{t("roleAdmin")}</SelectItem>
      </SelectContent>
    </Select>
  );
}
