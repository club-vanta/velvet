import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";
import { FaceCardName } from "../../components/faces/FaceCard";
import { bandStyle, visitBand } from "../../lib/visitBands";
import { formatGap, visitLabel } from "./nightCrowd";

type NightGuest = components["schemas"]["NightGuestPublic"];

/**
 * The card of one face of the night: who it is, which visit that night was,
 * the time since their previous one, and, with `showBack`, whether they came
 * back.
 */
export function NightFaceDetails({
  guest,
  showBack,
}: {
  guest: NightGuest;
  showBack: boolean;
}) {
  const { t, lang } = useLanguage();
  return (
    <>
      <FaceCardName>{guest.displayname}</FaceCardName>
      <p className="flex items-center gap-1.5 text-muted-foreground">
        <span
          className="size-2 rounded-full bg-(--band)"
          style={bandStyle(visitBand(guest.visit))}
        />
        <span data-cy="stats-face-card-visit">
          {t("statsThatNightVisit").replace(
            "{0}",
            visitLabel(guest.visit, t, lang),
          )}
        </span>
      </p>
      {guest.days_since_previous !== null && (
        <p className="text-muted-foreground">
          {t("statsSincePrevious")}:{" "}
          <span data-cy="stats-face-card-gap" className="text-foreground">
            {formatGap(guest.days_since_previous, t)}
          </span>
        </p>
      )}
      {showBack && (
        <p data-cy="stats-face-card-back">
          {t(guest.came_back ? "statsCameBackLater" : "statsNotBackYet")}
        </p>
      )}
    </>
  );
}
