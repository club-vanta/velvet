import { useState } from "react";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/lib/i18n";
import type { components } from "@/api/types";
import { useEditGuest } from "../api/useEditGuest";
import { editGuestBody } from "../lib/editGuestBody";
import { GuestConflictError } from "../lib/guestConflict";
import { DialogField } from "./DialogField";
import { GuestActionDialog } from "./GuestActionDialog";
import { GuestConflictNotice } from "./GuestConflictNotice";
import { HandleField } from "./HandleField";

// Only the identity fields are needed, so both GuestPublic and the
// meetup-scoped GuestWithBanPublic can be passed in.
type Guest = Pick<
  components["schemas"]["GuestPublic"],
  "id" | "displayname" | "instagram_username" | "phone" | "telegram_username"
>;

/**
 * Edits a guest. Phone, Instagram and Telegram are only for those who can edit
 * contact data (`canEditContact`, `guests:contact`): without it the fields are
 * not shown and their keys are never sent. A phone another guest has offers
 * the merge screen only with `canMerge`.
 */
export function EditGuestDialog({
  guest,
  canEditContact,
  canMerge,
  onClose,
}: {
  guest: Guest;
  canEditContact: boolean;
  canMerge: boolean;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const [displayname, setDisplayname] = useState(guest.displayname);
  const [instagram, setInstagram] = useState(guest.instagram_username ?? "");
  const [phone, setPhone] = useState(guest.phone ?? "");
  const [telegram, setTelegram] = useState(guest.telegram_username ?? "");
  const mutation = useEditGuest(guest.id);
  const conflict =
    mutation.error instanceof GuestConflictError ? mutation.error : null;
  const form = canEditContact
    ? { displayname, instagram, phone, telegram }
    : { displayname };

  return (
    <GuestActionDialog
      data-cy="edit-guest-dialog"
      title={t("editGuestDialogTitle")}
      confirmLabel={t("saveChanges")}
      pendingLabel={t("savingChanges")}
      isPending={mutation.isPending}
      canConfirm={!!displayname.trim()}
      onConfirm={() =>
        mutation.mutate(editGuestBody(guest, form), { onSuccess: onClose })
      }
      onClose={onClose}
    >
      <div className="space-y-3 py-2">
        <DialogField htmlFor="edit-guest-displayname" label={t("displayName")}>
          <Input
            id="edit-guest-displayname"
            data-cy="edit-guest-displayname"
            value={displayname}
            onChange={(e) => setDisplayname(e.target.value)}
            disabled={mutation.isPending}
          />
        </DialogField>
        {canEditContact && (
          <>
            <DialogField htmlFor="edit-guest-phone" label={t("phoneOptional")}>
              <Input
                id="edit-guest-phone"
                data-cy="edit-guest-phone"
                type="tel"
                autoComplete="off"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={mutation.isPending}
              />
            </DialogField>
            <HandleField
              network="instagram"
              id="edit-guest-instagram"
              value={instagram}
              onChange={setInstagram}
              disabled={mutation.isPending}
            />
            <HandleField
              network="telegram"
              id="edit-guest-telegram"
              value={telegram}
              onChange={setTelegram}
              disabled={mutation.isPending}
            />
          </>
        )}
        {conflict && (
          <GuestConflictNotice
            guestId={guest.id}
            otherGuestId={conflict.guestId}
            message={conflict.message}
            canMerge={canMerge}
          />
        )}
      </div>
    </GuestActionDialog>
  );
}
