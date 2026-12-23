import { Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useLanguage } from "@/lib/i18n";

/**
 * Says the data being saved belongs to another guest of the organization.
 * Who may merge (`canMerge`) gets a link to the screen that compares and
 * merges the two; anyone else is told an admin can.
 */
export function GuestConflictNotice({
  guestId,
  otherGuestId,
  message,
  canMerge,
}: {
  guestId: string;
  otherGuestId: string;
  message: string;
  canMerge: boolean;
}) {
  const { t } = useLanguage();
  return (
    <Alert data-cy="guest-conflict-notice">
      <Users />
      <AlertDescription>
        {message}{" "}
        {canMerge ? (
          <Link
            to={`/guests/${guestId}/merge?with=${otherGuestId}`}
            data-cy="guest-conflict-merge"
            className="font-medium text-foreground underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {t("compareAndMerge")}
          </Link>
        ) : (
          t("mergeAskAdmin")
        )}
      </AlertDescription>
    </Alert>
  );
}
