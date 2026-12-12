import { useParams, useSearchParams } from "react-router-dom";
import { MergeGuestsPage } from "./MergeGuestsPage";

// Keyed by both ids so swapping the guests, or picking another one, starts
// the page fresh instead of carrying over a merge that targets the old pair.
export function MergeGuestsRoute() {
  const { guestId } = useParams();
  const [searchParams] = useSearchParams();
  return <MergeGuestsPage key={`${guestId}:${searchParams.get("with")}`} />;
}
