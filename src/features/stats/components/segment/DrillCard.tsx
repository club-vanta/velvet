import { useId, type ReactNode } from "react";
import { ChartCard } from "../ChartCard";
import {
  useSegmentSelection,
  type SegmentSelection,
} from "../../hooks/useSegmentSelection";
import type { SegmentKind } from "../../lib/segment";
import { SegmentPanel } from "./SegmentPanel";
import { SegmentPicker, type SegmentOption } from "./SegmentPicker";

/**
 * A chart card whose groups open in detail: the chart (which may toggle a
 * group from its bars, then say so with `barsToggle`), the group buttons,
 * and the detail of the open group right under the card.
 */
export function DrillCard({
  title,
  kind,
  options,
  barsToggle = false,
  children,
}: {
  title: string;
  kind: SegmentKind;
  /** The chart's groups, in its order. */
  options: SegmentOption[];
  /** Whether a bar of the chart opens its group. */
  barsToggle?: boolean;
  children: (headingId: string, selection: SegmentSelection) => ReactNode;
}) {
  const selection = useSegmentSelection();
  const panelId = useId();
  const open = options.find((o) => o.value === selection.selected);
  // A group gone from the chart (new filters) closes its detail for good, so
  // it does not pop back open when the filters bring the group back.
  if (selection.selected !== null && !open) selection.close();

  return (
    <>
      <ChartCard title={title}>
        {(headingId) => (
          <>
            {children(headingId, selection)}
            <SegmentPicker
              options={options}
              selected={open?.value ?? null}
              onToggle={selection.toggle}
              controls={panelId}
              kind={kind}
              barsToggle={barsToggle}
            />
          </>
        )}
      </ChartCard>
      {open && (
        <SegmentPanel
          id={panelId}
          segment={{ kind, value: open.value }}
          label={open.label}
          onClose={selection.close}
        />
      )}
    </>
  );
}
