/** The filters of an org stats request: a local-day range and one event. */
export type StatsQuery = { from?: string; to?: string; meetupId?: string };

/** The filters as every org stats endpoint takes them. */
export function statsQueryParams(query: StatsQuery) {
  return { from: query.from, to: query.to, meetup_id: query.meetupId };
}
