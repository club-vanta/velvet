import type { components } from "@/api/types";

type Guest = Pick<
  components["schemas"]["GuestPublic"],
  "displayname" | "instagram_username" | "phone" | "telegram_username"
>;
type UpdateGuestRequest = components["schemas"]["UpdateGuestRequest"];

/** The form of the edit dialog. Contact fields are absent for staff. */
export type EditGuestForm = {
  displayname: string;
  instagram?: string;
  phone?: string;
  telegram?: string;
};

/**
 * The PATCH body for an edit: only the fields that changed. The backend
 * leaves an omitted key alone, so an unchanged field is never sent, and a
 * cleared Instagram handle, phone or Telegram handle is sent as an explicit null. A blank name
 * is never sent, since a guest's name cannot be cleared. A contact field the
 * form does not have is never sent: the backend refuses the key from staff.
 */
export function editGuestBody(
  guest: Guest,
  form: EditGuestForm,
): UpdateGuestRequest {
  const body: UpdateGuestRequest = {};
  const displayname = form.displayname.trim();
  if (displayname && displayname !== guest.displayname) {
    body.displayname = displayname;
  }
  const instagram = changedValue(form.instagram, guest.instagram_username);
  if (instagram !== undefined) body.instagram_username = instagram;
  const phone = changedValue(form.phone, guest.phone);
  if (phone !== undefined) body.phone = phone;
  const telegram = changedValue(form.telegram, guest.telegram_username);
  if (telegram !== undefined) body.telegram_username = telegram;
  return body;
}

/** The trimmed new value, null when cleared, undefined when unchanged. */
function changedValue(
  value: string | undefined,
  current: string | null,
): string | null | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  if (trimmed === (current ?? "")) return undefined;
  return trimmed === "" ? null : trimmed;
}
