import { useState } from "react";

export type SegmentSelection = {
  /** The value of the group open in detail, or null when none is. */
  selected: string | null;
  /** Opens a group, or closes it when it is already open. */
  toggle: (value: string) => void;
  close: () => void;
};

/** Which group of one chart is open in detail. */
export function useSegmentSelection(): SegmentSelection {
  const [selected, setSelected] = useState<string | null>(null);
  return {
    selected,
    toggle: (value) =>
      setSelected((current) => (current === value ? null : value)),
    close: () => setSelected(null),
  };
}
