import type { components } from "@/api/types";

type Guest = components["schemas"]["GuestPublic"];

/** A field two guests cannot both keep: the merge is refused. */
export type MergeConflict = "mazmo" | "phone";

export type MergePreview = {
  result: Pick<
    Guest,
    | "displayname"
    | "mazmo_handle"
    | "phone"
    | "instagram_username"
    | "telegram_username"
  >;
  conflicts: MergeConflict[];
};

/**
 * What the guest that stays looks like after absorbing the other, with the
 * backend's rules: the name of `keep`; the Mazmo account and the phone of
 * whichever has one, and a conflict if both have different ones (Mazmo
 * compared by user id); the Instagram and the Telegram of `keep`, or of
 * `absorb` if `keep` has none.
 */
export function mergePreview(keep: Guest, absorb: Guest): MergePreview {
  const conflicts: MergeConflict[] = [];
  if (
    keep.mazmo_user_id !== null &&
    absorb.mazmo_user_id !== null &&
    keep.mazmo_user_id !== absorb.mazmo_user_id
  ) {
    conflicts.push("mazmo");
  }
  if (keep.phone && absorb.phone && keep.phone !== absorb.phone) {
    conflicts.push("phone");
  }
  const mazmoFrom = keep.mazmo_user_id !== null ? keep : absorb;
  return {
    result: {
      displayname: keep.displayname,
      mazmo_handle: mazmoFrom.mazmo_handle,
      phone: keep.phone ?? absorb.phone,
      instagram_username: keep.instagram_username ?? absorb.instagram_username,
      telegram_username: keep.telegram_username ?? absorb.telegram_username,
    },
    conflicts,
  };
}
