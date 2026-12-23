import { useId } from "react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";
import type { components } from "@/api/types";
import type { ProfileAction } from "../lib/guestActions";
import { unlinkBlockedReason, type VantStatus } from "../lib/vantStatus";

type Guest = components["schemas"]["GuestPublic"];

/**
 * The buttons above a profile, each behind its permission: edit, link and
 * unlink `canEdit`, merge `canMerge`, vant and unvant `canBan`. Vant, unvant
 * and unlink also need the org's vant state: vant and unvant only appear
 * once it has loaded, and unlink stays disabled, saying why, until the
 * guest is known not vanted.
 */
export function GuestProfileActions({
  guest,
  status,
  canEdit,
  canBan,
  canMerge,
  unbanPending,
  onAction,
}: {
  guest: Guest;
  status: VantStatus;
  canEdit: boolean;
  canBan: boolean;
  canMerge: boolean;
  unbanPending: boolean;
  onAction: (action: ProfileAction, guest: Guest) => void;
}) {
  const { t } = useLanguage();
  const vanted = status === "vanted";
  const unlinkBlocked = unlinkBlockedReason(status);
  const hintId = useId();
  return (
    <>
      {canEdit && (
        <>
          <Button
            variant="outline"
            size="sm"
            data-cy="guest-profile-edit"
            onClick={() => onAction("edit", guest)}
          >
            {t("editGuest")}
          </Button>
          {guest.mazmo_handle ? (
            <Button
              variant="outline"
              size="sm"
              data-cy="guest-profile-unlink"
              onClick={() => onAction("unlink", guest)}
              disabled={!!unlinkBlocked}
              aria-describedby={unlinkBlocked ? hintId : undefined}
            >
              {t("unlinkMazmoAccount")}
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              data-cy="guest-profile-link"
              onClick={() => onAction("link", guest)}
            >
              {t("linkMazmoAccount")}
            </Button>
          )}
        </>
      )}
      {canMerge && (
        <Button
          variant="outline"
          size="sm"
          data-cy="guest-profile-merge"
          onClick={() => onAction("merge", guest)}
        >
          {t("mergeGuest")}
        </Button>
      )}
      {canBan &&
        status !== "unknown" &&
        (vanted ? (
          <Button
            variant="outline"
            size="sm"
            data-cy="guest-profile-unban"
            onClick={() => onAction("unban", guest)}
            disabled={unbanPending}
          >
            {t("unban")}
          </Button>
        ) : (
          <Button
            variant="destructive"
            size="sm"
            data-cy="guest-profile-ban"
            onClick={() => onAction("ban", guest)}
          >
            {t("ban")}
          </Button>
        ))}
      {canEdit && guest.mazmo_handle && unlinkBlocked && (
        // A disabled button can't be focused, so the reason is on screen.
        <p
          id={hintId}
          data-cy="guest-profile-unlink-hint"
          className="basis-full text-xs text-muted-foreground"
        >
          {t(unlinkBlocked)}
        </p>
      )}
    </>
  );
}
