import { useParams } from "react-router-dom";
import { MeetupHeaderSkeleton } from "./components/MeetupHeaderSkeleton";
import { useOrgFromUrl } from "./hooks/useOrgFromUrl";
import { MeetupDetailPage } from "./MeetupDetailPage";

// Keyed by id so following a link from one meetup to another (from a guest's
// profile sheet) starts the page fresh, instead of carrying over the open
// sheet, search, filters, dialogs, and any pending refresh of the previous
// meetup.
// A link that names an org (a sign-up alert) switches to it first, so the
// page never asks the wrong org for the meetup.
export function MeetupDetailRoute() {
  const { id } = useParams();
  const { switching } = useOrgFromUrl();
  if (switching) return <MeetupHeaderSkeleton />;
  return <MeetupDetailPage key={id} />;
}
