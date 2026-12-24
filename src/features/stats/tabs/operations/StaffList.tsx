import type { components } from "@/api/types";
import { actorName } from "@/domain/actor";
import { useLanguage } from "@/lib/i18n";
import { formatCount } from "../../lib/statsFormat";

type Operations = components["schemas"]["OperationsStatsPublic"];
type StaffRow = Operations["staff"][number];

/** A staff member's row by user id, a token's by token id, and one for the rest. */
function rowId(member: StaffRow): string {
  if (member.user_id !== null) return String(member.user_id);
  if (member.token_id !== null) return `token-${member.token_id}`;
  return "none";
}

/**
 * Check-ins of each staff member and each API token; those with no recorded
 * checker share one row.
 */
export function StaffList({ staff }: { staff: Operations["staff"] }) {
  const { t, lang } = useLanguage();

  return (
    <ul className="divide-y text-sm">
      {staff.map((member) => (
        <li
          key={rowId(member)}
          data-cy={`stats-staff-${rowId(member)}`}
          className="flex items-baseline justify-between gap-3 py-1.5"
        >
          <span data-cy="stats-staff-name" className="min-w-0 break-words">
            {actorName(member.username, member.token_name, t) ??
              t("statsNoChecker")}
          </span>
          <span data-cy="stats-staff-count" className="tabular-nums">
            {formatCount(member.checkins, lang)}
          </span>
        </li>
      ))}
    </ul>
  );
}
