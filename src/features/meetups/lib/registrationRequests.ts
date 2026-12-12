import type { components } from "@/api/types";

type RegistrationRequest = components["schemas"]["RegistrationRequestOut"];

export type RequestFilter = components["schemas"]["RegistrationStatus"];

export const REQUEST_FILTERS: readonly RequestFilter[] = [
  "pending",
  "approved",
  "rejected",
  "expired",
];

const byCreated = (a: RegistrationRequest, b: RegistrationRequest) =>
  a.created_at.localeCompare(b.created_at);

/**
 * The meetup's requests by status. Pending ones go oldest first, since they
 * are answered in the order they came; the rest newest first.
 */
export function groupRequests(
  requests: readonly RegistrationRequest[],
): Record<RequestFilter, RegistrationRequest[]> {
  const groups: Record<RequestFilter, RegistrationRequest[]> = {
    pending: [],
    approved: [],
    rejected: [],
    expired: [],
  };
  for (const request of requests) groups[request.status].push(request);
  groups.pending.sort(byCreated);
  for (const filter of ["approved", "rejected", "expired"] as const)
    groups[filter].sort((a, b) => byCreated(b, a));
  return groups;
}

/** Approved requests nobody wrote to yet, and the ones already written to. */
export function splitApproved(approved: readonly RegistrationRequest[]): {
  toContact: RegistrationRequest[];
  contacted: RegistrationRequest[];
} {
  return {
    toContact: approved.filter((r) => r.contacted_at === null),
    contacted: approved.filter((r) => r.contacted_at !== null),
  };
}

/**
 * The Telegram handle approving `request` would replace: the one saved on
 * the guest its phone belongs to, when it differs from the request's. Null
 * when nothing is saved (approving just stores it) or for staff, who never
 * get either handle.
 */
export function replacedTelegram(request: RegistrationRequest): string | null {
  const saved = request.signals.guest_telegram_username;
  return saved &&
    request.telegram_username &&
    saved !== request.telegram_username
    ? saved
    : null;
}
