import { GuestAvatar } from "@/components/GuestAvatar";
import { cn } from "@/lib/utils";
import { bandStyle, FADED, type VisitBand } from "../../lib/visitBands";

/** What a face needs of a person; every stats list of people has these. */
export type FacePerson = {
  guest_id: string;
  displayname: string;
  avatar_url: string | null;
};

/**
 * A person's face ringed in the colour of their visit band, popping in after
 * `delayMs`. Hover shows its card; on a phone a tap does, and a scroll that
 * starts on it does not (it ends in pointercancel, not pointerup).
 */
export function Face<P extends FacePerson>({
  person,
  band,
  faded,
  delayMs,
  onShow,
  "data-cy": dataCy,
}: {
  person: P;
  band: VisitBand;
  faded: boolean;
  delayMs: number;
  onShow: (face: HTMLElement, person: P) => void;
  "data-cy"?: string;
}) {
  return (
    <span
      data-guest={person.guest_id}
      data-cy={dataCy ?? `stats-face-${person.guest_id}`}
      data-faded={faded}
      className="group inline-flex animate-in rounded-full ring-2 ring-(--band) transition-transform duration-150 fill-mode-both fade-in zoom-in-50 hover:scale-110 motion-reduce:animate-none"
      style={{ ...bandStyle(band), animationDelay: `${delayMs}ms` }}
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch") onShow(e.currentTarget, person);
      }}
      onPointerUp={(e) => {
        if (e.pointerType === "touch") onShow(e.currentTarget, person);
      }}
    >
      <GuestAvatar
        name={person.displayname}
        src={person.avatar_url}
        className={cn(
          "transition duration-150 group-hover:opacity-100 group-hover:grayscale-0 sm:size-10 sm:text-sm",
          faded && FADED,
        )}
      />
    </span>
  );
}
