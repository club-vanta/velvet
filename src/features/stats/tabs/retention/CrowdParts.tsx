import { cn } from "@/lib/utils";
import { bandStyle, FADED, type VisitBand } from "../../lib/visitBands";

/** The share of each band as one bar across the card, growing in from the left. */
export function CompositionBar({
  bands,
}: {
  bands: { band: VisitBand; count: number }[];
}) {
  return (
    <div className="flex h-2.5 w-full origin-left animate-bar-grow gap-0.5 overflow-hidden rounded-full motion-reduce:animate-none">
      {bands
        .filter((b) => b.count > 0)
        .map(({ band, count }) => (
          <div
            key={band}
            data-cy={`stats-crowd-share-${band}`}
            className="h-full bg-(--band)"
            style={{ ...bandStyle(band), flexGrow: count }}
          />
        ))}
    </div>
  );
}

/** A sample face for the legend: a ring, vivid or faded. */
function LegendFace({ faded }: { faded: boolean }) {
  return (
    <span
      className="rounded-full ring-2 ring-(--band)"
      style={bandStyle("regular")}
    >
      <span
        className={cn("block size-3 rounded-full bg-(--band)", faded && FADED)}
      />
    </span>
  );
}

/** What a wall of faces shows, and what a vivid and a faded face mean. */
export function CrowdLegend({
  hint,
  vivid,
  faded,
}: {
  hint: string;
  vivid: string;
  faded: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <p>{hint}</p>
      <p className="flex items-center gap-1.5">
        <LegendFace faded={false} />
        {vivid}
      </p>
      <p className="flex items-center gap-1.5">
        <LegendFace faded />
        {faded}
      </p>
    </div>
  );
}
