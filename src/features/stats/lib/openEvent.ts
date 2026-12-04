/**
 * Props for the bars of a per-event chart that open the event they stand
 * for: a click on any bar of row `index` calls `onOpen` with its meetup id.
 * Without `onOpen` the bars stay plain.
 */
export function openEventBar<T extends { meetup_id: string }>(
  rows: T[],
  onOpen: ((meetupId: string) => void) | undefined,
): { className?: string; onClick?: (data: unknown, index: number) => void } {
  if (!onOpen) return {};
  return {
    className: "cursor-pointer",
    onClick: (_, index) => onOpen(rows[index].meetup_id),
  };
}
