import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { TICKER_HINT, normalizeTicker } from "@/services/ticker";
import { formatSnapshotDate, type SnapshotManifest } from "@/services/price-snapshot";
import type { PriceMode } from "@/services/stock-data.service";

interface StockInputProps {
  onAnalyze: (ticker: string, timeframe: string) => void;
  loading?: boolean;
  mode: PriceMode;
  snapshot?: SnapshotManifest;
}

const TIMEFRAMES = [
  { value: "1M", label: "1M", note: "Too short to train; rule-based score" },
  { value: "3M", label: "3M", note: "Trains the models; too few days to score them" },
  { value: "6M", label: "6M", note: "Trains and scores on about 21 held-out days" },
  { value: "1Y", label: "1Y", note: "Trains and scores on about 46 held-out days" },
];

const StockInput = ({ onAnalyze, loading, mode, snapshot }: StockInputProps) => {
  const [ticker, setTicker] = useState("");
  // 1Y is the only timeframe with enough held-out days to judge the models properly
  const [timeframe, setTimeframe] = useState("1Y");
  const [invalid, setInvalid] = useState(false);

  const run = (symbol: string) => {
    setTicker(symbol);
    setInvalid(false);
    onAnalyze(symbol, timeframe);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const symbol = normalizeTicker(ticker);
    setInvalid(!symbol);
    if (symbol) {
      onAnalyze(symbol, timeframe);
    }
  };

  const timeframeNote = TIMEFRAMES.find((t) => t.value === timeframe)?.note;

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="flex flex-1 items-center gap-3 rounded-md border border-ink bg-card px-4 shadow-[3px_3px_0_hsl(var(--ink))] focus-within:ring-2 focus-within:ring-ring">
            <span className="eyebrow shrink-0">Ticker</span>
            <input
              type="text"
              placeholder="AAPL"
              value={ticker}
              onChange={(e) => {
                setTicker(e.target.value);
                setInvalid(false);
              }}
              className="h-14 w-full min-w-0 bg-transparent font-mono text-2xl font-medium uppercase tracking-wide placeholder:text-ink/25 focus:outline-none"
              maxLength={12}
              autoComplete="off"
              spellCheck={false}
              aria-label="Ticker symbol"
              aria-invalid={invalid}
              aria-describedby={invalid ? "ticker-error" : undefined}
            />
          </label>
          <button
            type="submit"
            disabled={loading || !ticker.trim()}
            className="flex h-14 items-center justify-center gap-2 rounded-md bg-ink px-6 font-medium text-paper transition-colors hover:bg-ink/85 disabled:cursor-not-allowed disabled:bg-ink/40"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
                Training
              </>
            ) : (
              <>
                Run forecast
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div role="radiogroup" aria-label="History" className="flex rounded-md border border-ink/70 p-0.5">
            {TIMEFRAMES.map((t) => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={timeframe === t.value}
                onClick={() => setTimeframe(t.value)}
                className={`rounded px-3 py-1 font-mono text-sm transition-colors ${
                  timeframe === t.value ? "bg-ink text-paper" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">{timeframeNote}</p>
        </div>

        {invalid && (
          <p id="ticker-error" className="text-sm text-destructive">
            That doesn't look like a ticker. {TICKER_HINT}.
          </p>
        )}
      </form>

      {snapshot && (
        <div className="space-y-2.5">
          <p className="eyebrow">
            {mode === "snapshot"
              ? `${snapshot.tickers.length} tickers in this snapshot · closes through ${formatSnapshotDate(snapshot.asOf)}`
              : "Live prices through the dev proxy · any ticker works · try one of these"}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {snapshot.tickers.map((entry) => (
              <button
                key={entry.symbol}
                type="button"
                title={entry.name}
                disabled={loading}
                onClick={() => run(entry.symbol)}
                className="rounded border border-ink/25 bg-card/70 px-2 py-1 font-mono text-xs font-medium transition-colors hover:border-ink hover:bg-ink hover:text-paper disabled:opacity-50"
              >
                {entry.symbol}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default StockInput;
