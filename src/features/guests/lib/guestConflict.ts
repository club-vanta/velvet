/**
 * Readers for the 409s that point to another guest of the organization
 * (`phone_taken` on edit, `mazmo_taken` on link). Both carry
 * `detail.guest_id`, so the reader does not look at the code.
 */

function objectDetail(error: unknown): Record<string, unknown> | null {
  const detail = (error as { detail?: unknown } | null | undefined)?.detail;
  return detail !== null && typeof detail === "object" && !Array.isArray(detail)
    ? (detail as Record<string, unknown>)
    : null;
}

/** The other guest's id from an error `detail` object, or null. */
export function conflictGuestId(error: unknown): string | null {
  const guestId = objectDetail(error)?.guest_id;
  return typeof guestId === "string" ? guestId : null;
}

/** The error code: `detail` when it is a string, or `detail.code`. */
export function apiErrorCode(error: unknown): string | null {
  const detail = (error as { detail?: unknown } | null | undefined)?.detail;
  if (typeof detail === "string") return detail;
  const code = objectDetail(error)?.code;
  return typeof code === "string" ? code : null;
}

/** A save the backend refused because the data belongs to another guest. */
export class GuestConflictError extends Error {
  readonly guestId: string;

  constructor(message: string, guestId: string) {
    super(message);
    this.name = "GuestConflictError";
    this.guestId = guestId;
  }
}
