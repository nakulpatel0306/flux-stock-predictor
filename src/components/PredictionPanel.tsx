import { MIN_HOLDOUT_SAMPLES } from "@/models/dataset";
import type { PredictionResult } from "@/types";

interface PredictionPanelProps {
  prediction: PredictionResult;
}

const CONFIDENCE_NOTE: Record<PredictionResult["confidence"], string> = {
  high: "Beat always-up, models agree, lean of 15+ points",
  medium: "Beat always-up, models agree, lean of 5+ points",
  low: "Needs a holdout win, agreeing models and a lean",
};

const PredictionPanel = ({ prediction }: PredictionPanelProps) => {
  const { direction, probability, expectedReturn, confidence, nextDayPrice, method, holdout } = prediction;
  const up = direction === "up";
  const upProbability = up ? probability : 100 - probability;
  const holdoutMeasured = holdout !== null && holdout.samples >= MIN_HOLDOUT_SAMPLES;
  const tone = up ? "text-bullish" : "text-bearish";

  const rows = [
    {
      label: "Expected return",
      value: `${expectedReturn >= 0 ? "+" : ""}${expectedReturn.toFixed(2)}%`,
      className: expectedReturn >= 0 ? "text-bullish" : "text-bearish",
    },
    { label: "Implied close", value: `$${nextDayPrice.toFixed(2)}` },
    {
      label: "Holdout accuracy",
      value: holdoutMeasured ? `${holdout.accuracy}% vs ${holdout.baselineAccuracy}%` : "n/a",
      note: holdoutMeasured ? "models vs always-up" : undefined,
    },
    { label: "Confidence", value: confidence, note: CONFIDENCE_NOTE[confidence], className: "capitalize" },
  ];

  return (
    <div className="flex h-full flex-col">
      <p className="eyebrow">Next session</p>

      <div className="mt-2 flex items-end justify-between gap-4">
        <div className={`font-serif text-7xl leading-[0.85] sm:text-8xl ${tone}`}>{up ? "Up" : "Down"}</div>
        <div className="text-right">
          <div className="font-mono text-3xl font-medium tabular">{probability}%</div>
          <div className="text-xs text-muted-foreground">probability</div>
        </div>
      </div>

      {/* P(up) on a 0-100 scale: the fill runs from the 50% line to the forecast, so its length is the lean */}
      <div className="mt-6" aria-hidden="true">
        <div className="relative h-2.5 rounded-sm bg-secondary">
          <div
            className={`absolute inset-y-0 rounded-sm ${up ? "bg-bullish" : "bg-bearish"}`}
            style={{ left: `${Math.min(50, upProbability)}%`, width: `${Math.abs(upProbability - 50)}%` }}
          />
          <div className="absolute -inset-y-1 left-1/2 w-px bg-ink" />
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[10px] text-muted-foreground">
          <span>Down</span>
          <span>50 / 50</span>
          <span>Up</span>
        </div>
      </div>

      <dl className="mt-6 divide-y divide-rule border-y border-rule">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-sm text-muted-foreground">{row.label}</dt>
            <dd className="text-right">
              <div className={`font-mono text-sm font-medium tabular ${row.className ?? ""}`}>{row.value}</div>
              {row.note && <div className="text-[11px] text-muted-foreground">{row.note}</div>}
            </dd>
          </div>
        ))}
      </dl>

      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        {method === "ensemble"
          ? "Blend of three models trained on this price history. Expected return applies the up probability to the stock's average up and down day over the last 60 sessions."
          : "Rule-based score from technical indicators: this timeframe has too little history to train the models. Pick 3M or longer for the ML forecast."}{" "}
        <span className="font-medium text-foreground">Not financial advice.</span>
      </p>
    </div>
  );
};

export default PredictionPanel;
