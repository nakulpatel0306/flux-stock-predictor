import { MIN_HOLDOUT_SAMPLES } from "@/models/dataset";
import type { PerformanceMetrics as Metrics, PredictionResult } from "@/types";

interface PerformanceMetricsProps {
  metrics: Metrics;
  prediction: PredictionResult;
}

const formatPct = (value: number | null) => (value === null ? "n/a" : `${value}%`);

const Bar = ({ label, value, strong }: { label: string; value: number; strong?: boolean }) => (
  <div className="grid grid-cols-[7.5rem_1fr_3.5rem] items-center gap-3 sm:grid-cols-[9rem_1fr_3.5rem]">
    <span className={`text-sm ${strong ? "font-medium" : "text-muted-foreground"}`}>{label}</span>
    <div className="relative h-5 bg-secondary">
      <div className={`absolute inset-y-0 left-0 ${strong ? "bg-ink" : "bg-ink/30"}`} style={{ width: `${value}%` }} />
      {/* Coin-flip reference */}
      <div className="absolute -inset-y-1 left-1/2 w-px bg-ink/50" />
    </div>
    <span className="text-right font-mono text-sm font-medium tabular">{value}%</span>
  </div>
);

const PerformanceMetrics = ({ metrics, prediction }: PerformanceMetricsProps) => {
  const { holdout } = prediction;
  const measured = holdout !== null && holdout.samples >= MIN_HOLDOUT_SAMPLES ? holdout : null;
  const edge = measured ? Math.round((measured.accuracy - measured.baselineAccuracy) * 10) / 10 : 0;

  const risk = [
    { label: "Sharpe ratio", value: metrics.sharpeRatio.toFixed(2), hint: "Annualized, risk-adjusted" },
    { label: "CAGR", value: `${metrics.cagr}%`, hint: "Growth rate, annualized" },
    { label: "Max drawdown", value: `-${metrics.maxDrawdown}%`, hint: "Worst peak to trough" },
    { label: "Up days", value: `${metrics.winRate}%`, hint: "Sessions that closed higher" },
    {
      label: "Avg daily return",
      value: `${metrics.avgReturn >= 0 ? "+" : ""}${metrics.avgReturn}%`,
      hint: "Mean close-to-close move",
    },
    { label: "Trades", value: String(metrics.totalTrades), hint: "5-day average crossover, long only" },
  ];

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
      <section>
        <div className="flex items-baseline justify-between border-b border-ink pb-2">
          <h3 className="font-serif text-3xl">Holdout test</h3>
          {measured && (
            <span className="font-mono text-xs text-muted-foreground">
              {measured.samples} unseen days
            </span>
          )}
        </div>

        {measured ? (
          <div className="mt-5 space-y-5">
            <div className="space-y-2.5">
              <Bar label="Flux's models" value={measured.accuracy} strong />
              <Bar label="Always guess up" value={measured.baselineAccuracy} />
            </div>
            <p className="text-sm leading-relaxed">
              <span className={`font-medium ${edge > 0 ? "text-bullish" : edge < 0 ? "text-bearish" : ""}`}>
                {edge > 0 ? `${edge} points better` : edge < 0 ? `${-edge} points worse` : "Level"}
              </span>{" "}
              than always guessing up. The models trained on the {measured.trainSamples} earlier days, then called each of
              the {measured.samples} most recent days without seeing them. On this little data a few points either way is
              noise, not skill.
            </p>
            <dl className="grid grid-cols-2 gap-px border border-rule bg-rule">
              <div className="bg-card p-3">
                <dt className="eyebrow">Precision</dt>
                <dd className="mt-1 font-mono text-lg font-medium tabular">{formatPct(measured.precision)}</dd>
                <dd className="text-xs text-muted-foreground">"Up" calls that were right</dd>
              </div>
              <div className="bg-card p-3">
                <dt className="eyebrow">Recall</dt>
                <dd className="mt-1 font-mono text-lg font-medium tabular">{formatPct(measured.recall)}</dd>
                <dd className="text-xs text-muted-foreground">Up days the models called</dd>
              </div>
            </dl>
          </div>
        ) : (
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
            {holdout
              ? `Only ${holdout.samples} recent days could be held out for testing, too few for a meaningful accuracy (at least ${MIN_HOLDOUT_SAMPLES} needed). Choose 6M or 1Y to see holdout results.`
              : "This timeframe has too little history to train the models, so there is nothing to evaluate. Choose 6M or 1Y to see holdout results."}
          </p>
        )}
      </section>

      <section>
        <div className="border-b border-ink pb-2">
          <h3 className="font-serif text-3xl">Risk &amp; return</h3>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-px border border-rule bg-rule sm:grid-cols-3">
          {risk.map((stat) => (
            <div key={stat.label} className="bg-card p-3">
              <dt className="eyebrow">{stat.label}</dt>
              <dd className="mt-1 font-mono text-lg font-medium tabular">{stat.value}</dd>
              <dd className="text-xs text-muted-foreground">{stat.hint}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-muted-foreground">For the period shown, from daily closes.</p>
      </section>
    </div>
  );
};

export default PerformanceMetrics;
