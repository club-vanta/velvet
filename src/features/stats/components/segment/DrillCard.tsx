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
 * group from its bars), the group buttons, and the detail of the open group
 * right under the card.
 */
export function DrillCard({
  title,
  kind,
  options,
  children,
}: {
  title: string;
  kind: SegmentKind;
  /** The chart's groups, in its order. */
  options: SegmentOption[];
  children: (headingId: string, selection: SegmentSelection) => ReactNode;
}) {
  const selection = useSegmentSelection();
  const panelId = useId();
  // A group gone from the chart (new filters) closes its detail.
  const open = options.find((o) => o.value === selection.selected);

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
