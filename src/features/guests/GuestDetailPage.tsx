import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useOrg, useOrgPermissions } from "@/domain/session";
import { useLanguage } from "@/lib/i18n";
import type { components } from "@/api/types";
import { useUnbanGuest } from "./api/useUnbanGuest";
import { GuestDialog, type OpenGuestDialog } from "./components/GuestDialog";
import { GuestProfile } from "./components/GuestProfile";
import { GuestProfileActions } from "./components/GuestProfileActions";
import { NoOrganization } from "./components/NoOrganization";
import { useLeaveOnOrgSwitch } from "./hooks/useLeaveOnOrgSwitch";
import type { ProfileAction } from "./lib/guestActions";
import { vantStatus } from "./lib/vantStatus";

type Guest = components["schemas"]["GuestPublic"];

/**
 * /guests/:guestId: one guest's profile, with the actions on it. Rendered
 * by GuestDetailRoute, keyed by the guest id.
 */
export function GuestDetailPage() {
  const { t } = useLanguage();
  const { guestId = "" } = useParams<{ guestId: string }>();
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.org_id ?? "";
  const can = useOrgPermissions();
  const [dialog, setDialog] = useState<OpenGuestDialog | null>(null);
  const unban = useUnbanGuest(orgId);

  const navigate = useNavigate();
  useLeaveOnOrgSwitch(orgId);

  if (!activeOrg) return <NoOrganization />;

  const onAction = (action: ProfileAction, guest: Guest) => {
    if (action === "unban") unban.mutate(guest);
    else if (action === "merge") navigate(`/guests/${guest.id}/merge`);
    else setDialog({ kind: action, guest });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6" data-cy="guest-page">
      <Link
        to="/guests"
        data-cy="guest-back"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("backToGuests")}
      </Link>

      <GuestProfile
        guestId={guestId}
        orgId={orgId}
        orgName={activeOrg.org_name}
        actions={(guest, ban, banKnown) => (
          <GuestProfileActions
            guest={guest}
            status={vantStatus(banKnown, !!ban)}
            canEdit={can.has("guests:edit")}
            canBan={can.has("guests:ban")}
            canMerge={can.has("guests:merge")}
            unbanPending={unban.isPending}
            onAction={onAction}
          />
        )}
      />

      <GuestDialog
        dialog={dialog}
        orgId={orgId}
        onClose={() => setDialog(null)}
      />
    </div>
  );
}
