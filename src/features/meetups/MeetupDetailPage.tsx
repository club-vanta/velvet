import { useParams } from "react-router-dom";
import { toast } from "sonner";
import { GUEST_TYPE_LABEL, type GuestType } from "@/domain/guest";
import { useOrg, useOrgPermissions } from "@/domain/session";
import { useLanguage } from "@/lib/i18n";
import type { components } from "@/api/types";
import { useCheckInGuest } from "./api/useCheckInGuest";
import { useMeetup } from "./api/useMeetup";
import { useMeetupGuests } from "./api/useMeetupGuests";
import { useSetGuestType } from "./api/useSetGuestType";
import { GuestList } from "./components/GuestList";
import { GuestListToolbar } from "./components/GuestListToolbar";
import { GuestProfileSheet } from "./components/GuestProfileSheet";
import { MeetupDialogs } from "./components/MeetupDialogs";
import { MeetupHeader } from "./components/MeetupHeader";
import { MeetupHeaderSkeleton } from "./components/MeetupHeaderSkeleton";
import { MeetupSummary } from "./components/MeetupSummary";
import { MeetupTabs } from "./components/MeetupTabs";
import { MeetupToolbar } from "./components/MeetupToolbar";
import { NoActiveOrg } from "./components/NoActiveOrg";
import { PendingRequestsNotice } from "./components/PendingRequestsNotice";
import { RegistrationRequestsTab } from "./components/RegistrationRequestsTab";
import { RetryAlert } from "./components/RetryAlert";
import { useGuestListView } from "./hooks/useGuestListView";
import { useMeetupDialogs } from "./hooks/useMeetupDialogs";
import { useMeetupTab } from "./hooks/useMeetupTab";
import { useProfileSheet } from "./hooks/useProfileSheet";
import { countFirstTime } from "./lib/firstTime";
import { checkedInMessage, type GuestRowContext } from "./lib/guestRow";

type MeetupGuest = components["schemas"]["MeetupGuestPublic"];

/**
 * The door: one meetup's header and tools, its weather and stats, and the
 * guest list staff check people in from. Rendered by MeetupDetailRoute,
 * keyed by the meetup id.
 */
export function MeetupDetailPage() {
  const { t } = useLanguage();
  const { id: meetupId = "" } = useParams<{ id: string }>();
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.org_id ?? "";
  const can = useOrgPermissions();
  const canCheckIn = can.has("door:checkin");
  const canManageMeetup = can.has("meetups:manage");

  const meetupQ = useMeetup(orgId, meetupId);
  const guestsQ = useMeetupGuests(orgId, meetupId);
  const checkIn = useCheckInGuest(orgId, meetupId);
  // One mutation for the page, not one per row: the list can hold 1000+.
  const setType = useSetGuestType(orgId, meetupId);
  const dialogs = useMeetupDialogs();
  const profile = useProfileSheet();
  const { tab, setTab } = useMeetupTab();

  const meetup = meetupQ.data;
  const requiresPayment = meetup?.requires_payment ?? false;
  const allGuests = guestsQ.data?.guests ?? [];
  const list = useGuestListView(allGuests, requiresPayment);
  const hasGuests = !guestsQ.isLoading && allGuests.length > 0;
  const firstTime = countFirstTime(allGuests);
  const pendingCount = meetup?.pending_requests_count ?? 0;

  function checkInGuest(guest: MeetupGuest) {
    if (guest.guest.is_banned) {
      dialogs.open({ kind: "checkInBanned", guest });
      return;
    }
    checkIn.mutate(guest.guest.id, {
      onSuccess: (data) => toast.success(checkedInMessage(t, data)),
      onError: (err) => toast.error(err.message),
    });
  }

  function setGuestType(guest: MeetupGuest, guestType: GuestType) {
    setType.mutate(
      { guestId: guest.guest.id, guestType },
      {
        onSuccess: (data) =>
          toast.success(
            t("guestTypeChanged")
              .replace("{0}", data.guest.displayname)
              .replace("{1}", t(GUEST_TYPE_LABEL[guestType])),
          ),
        onError: (err) => toast.error(err.message),
      },
    );
  }

  const ctx: GuestRowContext = {
    orgId,
    meetupId,
    canCheckIn,
    canManagePayments: can.has("payments:manage"),
    canSetGuestType: can.has("door:guest_type"),
    isFinalized: meetup?.is_finalized ?? false,
    requiresPayment,
    paymentStateKnown: meetupQ.isSuccess,
    checkingInId: checkIn.isPending ? checkIn.variables : null,
    onCheckIn: checkInGuest,
    onUndoCheckIn: (guest) => dialogs.open({ kind: "undoCheckIn", guest }),
    onMarkPaid: (guest) => dialogs.open({ kind: "markPaid", guest }),
    onUndoPayment: (guest) => dialogs.open({ kind: "undoPayment", guest }),
    onViewProfile: profile.show,
    settingType: setType.isPending,
    onSetGuestType: setGuestType,
  };

  if (!activeOrg) return <NoActiveOrg />;

  return (
    <div className="@container space-y-6" data-cy="meetup-page">
      {meetupQ.isLoading ? (
        <MeetupHeaderSkeleton />
      ) : meetupQ.isError || !meetup ? (
        <RetryAlert
          message={t("failedLoadMeetup")}
          onRetry={() => meetupQ.refetch()}
          data-cy="meetup-error"
        />
      ) : (
        <MeetupHeader
          orgId={orgId}
          meetup={meetup}
          canEditLocation={canManageMeetup}
          // Only who can decide is nudged to.
          notice={
            can.has("registrations:review") && pendingCount > 0 ? (
              <PendingRequestsNotice
                count={pendingCount}
                action={{ onReview: () => setTab("requests") }}
              />
            ) : undefined
          }
          toolbar={
            <MeetupToolbar
              orgId={orgId}
              meetup={meetup}
              canCheckIn={canCheckIn}
              canImport={can.has("meetups:import")}
              canManage={canManageMeetup}
              onAddWalkin={() => dialogs.open({ kind: "walkin" })}
              onTogglePayment={() =>
                dialogs.open({
                  kind: "paymentRequirement",
                  enabling: !meetup.requires_payment,
                })
              }
              onFinalize={() => dialogs.open({ kind: "finalize" })}
            />
          }
        />
      )}

      {meetupQ.isSuccess && (
        <MeetupSummary
          orgId={orgId}
          meetupId={meetupId}
          canRefreshWeather={canManageMeetup}
          // Keep the attendance slide while the list loads, so the weather
          // does not show alone and then get replaced by it.
          stats={
            hasGuests || guestsQ.isLoading
              ? {
                  requiresPayment,
                  firstTime: {
                    ...firstTime,
                    // The card counts active RSVPs only, so show the same guests.
                    onShowOnly: () => {
                      setTab("guests");
                      list.setFilters({
                        ...list.filters,
                        firstTimeOnly: true,
                        rsvp: "active",
                      });
                    },
                  },
                }
              : undefined
          }
        />
      )}

      <MeetupTabs
        tab={tab}
        onTab={setTab}
        pendingCount={pendingCount}
        guests={
          <>
            {hasGuests && (
              <GuestListToolbar
                search={list.search}
                onSearch={list.setSearch}
                filters={list.filters}
                onFilters={list.setFilters}
                sort={list.sort}
                onSort={list.setSort}
                requiresPayment={requiresPayment}
                shown={list.shown.length}
                total={allGuests.length}
              />
            )}

            {guestsQ.isError && (
              <RetryAlert
                message={t("failedLoadGuestList")}
                onRetry={() => guestsQ.refetch()}
                data-cy="guest-list-error"
              />
            )}

            <GuestList
              guests={list.shown}
              total={allGuests.length}
              loading={guestsQ.isLoading}
              loaded={guestsQ.isSuccess}
              searching={list.search.trim() !== ""}
              ctx={ctx}
              sort={list.sort}
              onSort={list.toggleSort}
            />
          </>
        }
        requests={
          meetup && <RegistrationRequestsTab orgId={orgId} meetup={meetup} />
        }
      />

      <MeetupDialogs
        dialog={dialogs.dialog}
        orgId={orgId}
        meetupId={meetupId}
        meetup={meetup}
        rsvpedIds={new Set(allGuests.map((g) => g.guest.id))}
        onClose={dialogs.close}
      />
      <GuestProfileSheet
        orgId={orgId}
        meetup={meetup}
        orgName={activeOrg.org_name}
        guest={profile.guest}
        open={profile.open}
        onOpenChange={profile.setOpen}
      />
    </div>
  );
}
