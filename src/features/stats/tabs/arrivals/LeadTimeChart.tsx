import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";
import { useGroupLabels } from "../../lib/groupLabels";
import { BAR_END_RIGHT, dimmed } from "../../lib/chartMarks";

type LeadRow = components["schemas"]["LeadTimeRowPublic"];

/**
 * How many signed up in each lead-time bucket, as horizontal bars. With
 * `onSelect`, a bar opens its bucket in detail and the others dim while
 * `selected` (an index) is open.
 */
export function LeadTimeChart({
  rows,
  selected,
  onSelect,
}: {
  rows: LeadRow[];
  selected?: number;
  onSelect?: (index: number) => void;
}) {
  const { t } = useLanguage();
  const labels = useGroupLabels();
  const config: ChartConfig = {
    signed_up: { label: t("statsSeriesSignedUp"), color: "var(--chart-2)" },
  };
  const data = rows.map((r) => ({
    label: labels.leadTime(r.bucket),
    signed_up: r.signed_up,
  }));

  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <BarChart data={data} layout="vertical">
        <CartesianGrid horizontal={false} />
        <XAxis
          type="number"
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          type="category"
          dataKey="label"
          width={80}
          tickLine={false}
          axisLine={false}
          interval={0}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar
          dataKey="signed_up"
          fill="var(--color-signed_up)"
          radius={BAR_END_RIGHT}
          className={onSelect && "cursor-pointer"}
          onClick={onSelect && ((_, index) => onSelect(index))}
        >
          {data.map((d, i) => (
            <Cell key={d.label} fillOpacity={dimmed(selected, i)} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
