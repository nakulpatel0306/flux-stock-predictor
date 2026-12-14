import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type DotProps } from "recharts";
import type { ChartDataPoint } from "@/types";

interface PriceChartProps {
  data: ChartDataPoint[];
}

const SignalDot = ({ cx, cy, payload }: DotProps & { payload?: ChartDataPoint }) => {
  if (!payload?.signal || cx === undefined || cy === undefined) return null;
  const buy = payload.signal === "buy";
  // Buy points up from below the line, sell points down from above it
  const tip = buy ? cy + 6 : cy - 6;
  const base = buy ? cy + 14 : cy - 14;
  return (
    <path
      d={`M${cx},${tip} L${cx - 5},${base} L${cx + 5},${base} Z`}
      fill={buy ? "hsl(var(--bullish))" : "hsl(var(--bearish))"}
    />
  );
};

const ChartTooltip = ({ active, payload }: { active?: boolean; payload?: { payload: ChartDataPoint }[] }) => {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="rounded border border-ink bg-card px-3 py-2 font-mono text-xs shadow-[2px_2px_0_hsl(var(--ink))]">
      <div className="text-muted-foreground">{point.date}</div>
      <div className="text-sm font-medium tabular">${point.price.toFixed(2)}</div>
      {point.signal && (
        <div className={point.signal === "buy" ? "text-bullish" : "text-bearish"}>
          {point.signal === "buy" ? "Crossed 2% above" : "Crossed 2% below"} its 5-day average
        </div>
      )}
    </div>
  );
};

const PriceChart = ({ data }: PriceChartProps) => {
  const prices = data.map((d) => d.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  // Round gridlines (1, 2 or 5 times a power of ten) about four to a chart, whatever the price level
  const rough = (max - min || max * 0.05) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? rough;
  const low = Math.floor(min / step) * step;
  const high = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => low + i * step);

  return (
    <div className="space-y-3">
      <div className="h-72 sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 16, right: 4, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="price-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--ink))" stopOpacity={0.14} />
                <stop offset="100%" stopColor="hsl(var(--ink))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="hsl(var(--rule))" strokeDasharray="2 4" vertical={false} />
            <XAxis
              dataKey="date"
              axisLine={{ stroke: "hsl(var(--ink))" }}
              tickLine={false}
              minTickGap={36}
              tick={{ fontSize: 11, fontFamily: "IBM Plex Mono", fill: "hsl(var(--muted-foreground))" }}
            />
            <YAxis
              orientation="right"
              domain={[low, high]}
              ticks={ticks}
              axisLine={false}
              tickLine={false}
              width={52}
              tickFormatter={(value: number) => value.toFixed(step >= 1 ? 0 : 2)}
              tick={{ fontSize: 11, fontFamily: "IBM Plex Mono", fill: "hsl(var(--muted-foreground))" }}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "hsl(var(--ink))", strokeDasharray: "3 3" }} />
            <Area
              type="linear"
              dataKey="price"
              stroke="hsl(var(--ink))"
              strokeWidth={1.75}
              fill="url(#price-fill)"
              dot={<SignalDot />}
              activeDot={{ r: 4, fill: "hsl(var(--ink))", stroke: "hsl(var(--card))", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <svg viewBox="0 0 10 8" className="h-2 w-2.5 fill-bullish" aria-hidden="true">
            <path d="M5 0 10 8H0Z" />
          </svg>
          Buy: price crosses 2% above its 5-day average
        </span>
        <span className="flex items-center gap-1.5">
          <svg viewBox="0 0 10 8" className="h-2 w-2.5 fill-bearish" aria-hidden="true">
            <path d="M5 8 10 0H0Z" />
          </svg>
          Sell: crosses 2% below it
        </span>
      </div>
    </div>
  );
};

export default PriceChart;
