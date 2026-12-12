import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { GuestProfile } from "@/features/guests";
import { useLanguage } from "@/lib/i18n";
import type { components } from "@/api/types";
import { approvalMessage } from "../lib/approvalMessage";
import { ChatButton } from "./ChatButton";

type MeetupGuest = components["schemas"]["MeetupGuestPublic"];
type Meetup = components["schemas"]["MeetupPublic"];

/**
 * A guest's profile beside the list, with a link to their full page. An
 * admin, the only one who gets phones and Telegram handles, can also write
 * to them on WhatsApp or Telegram.
 */
export function GuestProfileSheet({
  orgId,
  meetup,
  orgName,
  guest,
  open,
  onOpenChange,
}: {
  orgId: string;
  meetup: Meetup | undefined;
  orgName: string;
  /** Kept while the sheet slides out, so its content stays put. */
  guest: MeetupGuest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useLanguage();
  // The message invites them to this meetup: not after it closed, and never
  // to a banned guest.
  const message =
    guest && meetup && !meetup.is_finalized && !guest.guest.is_banned
      ? approvalMessage({
          alias: guest.guest.displayname,
          meetupName: meetup.name,
          date: meetup.date,
        })
      : null;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        data-cy="guest-profile-sheet"
      >
        <SheetHeader className="sr-only">
          <SheetTitle>
            {t("guestProfileOf").replace("{0}", guest?.guest.displayname ?? "")}
          </SheetTitle>
        </SheetHeader>
        {guest && (
          <>
            <div className="px-4 pt-10">
              <GuestProfile
                key={guest.guest.id}
                guestId={guest.guest.id}
                orgId={orgId}
                orgName={orgName}
                titleAs="h2"
                knownBanned={guest.guest.is_banned}
              />
            </div>
            <SheetFooter>
              {message && guest.guest.phone && (
                <ChatButton
                  channel="whatsapp"
                  to={guest.guest.phone}
                  text={message}
                />
              )}
              {message && guest.guest.telegram_username && (
                <ChatButton
                  channel="telegram"
                  to={guest.guest.telegram_username}
                  text={message}
                />
              )}
              <Link
                to={`/guests/${guest.guest.id}`}
                className={buttonVariants({ variant: "outline" })}
                data-cy="guest-profile-open-full"
              >
                {t("openFullProfile")}
              </Link>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
