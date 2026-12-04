import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { TooltipBox } from "../TooltipBox";

/** Where the card sits over a face: centred, or flush with the face near an edge. */
export type Align = "start" | "center" | "end";

export type Shown<P> = {
  person: P;
  x: number;
  y: number;
  align: Align;
};

const ALIGN_CLASS: Record<Align, string> = {
  start: "",
  center: "-translate-x-1/2",
  end: "-translate-x-full",
};

/** The card over one face, at the spot `useFaceCard` worked out; children say who it is. */
export function FaceCard({
  x,
  y,
  align,
  children,
}: {
  x: number;
  y: number;
  align: Align;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        // w-max: an absolute box is otherwise only as wide as the room to
        // its right, and would wrap word by word near the edge.
        "pointer-events-none absolute z-10 w-max max-w-64 -translate-y-full pb-2",
        ALIGN_CLASS[align],
      )}
      style={{ left: x, top: y }}
    >
      <TooltipBox>{children}</TooltipBox>
    </div>
  );
}

/** The name line every face card starts with. */
export function FaceCardName({ children }: { children: ReactNode }) {
  return (
    <p data-cy="stats-face-card-name" className="font-medium">
      {children}
    </p>
  );
}
