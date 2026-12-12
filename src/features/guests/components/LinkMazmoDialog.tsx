import { useState } from "react";
import { InputWithPrefix } from "@/components/ui/input-with-prefix";
import { useLanguage } from "@/lib/i18n";
import { useLinkMazmo } from "../api/useMazmoLink";
import { GuestConflictError } from "../lib/guestConflict";
import { DialogField } from "./DialogField";
import { GuestActionDialog } from "./GuestActionDialog";
import { GuestConflictNotice } from "./GuestConflictNotice";

/**
 * Links a guest to a Mazmo account. An account that belongs to another
 * guest of the org is shown in the dialog, with the way to merge the two.
 */
export function LinkMazmoDialog({
  guest,
  canMerge,
  onClose,
}: {
  guest: { id: string };
  canMerge: boolean;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const [username, setUsername] = useState("");
  const mutation = useLinkMazmo(guest.id);
  const conflict =
    mutation.error instanceof GuestConflictError ? mutation.error : null;

  return (
    <GuestActionDialog
      data-cy="link-mazmo-dialog"
      title={t("linkMazmoDialogTitle")}
      confirmLabel={t("link")}
      pendingLabel={t("linking")}
      isPending={mutation.isPending}
      canConfirm={!!username.trim()}
      onConfirm={() => mutation.mutate(username.trim(), { onSuccess: onClose })}
      onClose={onClose}
    >
      <div className="space-y-3 py-2">
        <DialogField htmlFor="link-mazmo-username" label={t("mazmoUsername")}>
          <InputWithPrefix
            id="link-mazmo-username"
            data-cy="link-mazmo-username"
            prefix="@"
            placeholder="cindydark"
            autoComplete="off"
            autoCapitalize="none"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={mutation.isPending}
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
          />
        </DialogField>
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
