/**
 * Main Index Page
 * Handles stock analysis workflow: fetch data -> ML prediction -> display results
 */

import { useEffect, useRef, useState } from "react";
import Header from "@/components/Header";
import TickerTape from "@/components/TickerTape";
import StockInput from "@/components/StockInput";
import PriceChart from "@/components/PriceChart";
import PredictionPanel from "@/components/PredictionPanel";
import PerformanceMetrics from "@/components/PerformanceMetrics";
import Method from "@/components/Method";
import { AlertCircle } from "lucide-react";
import { PRICE_MODE, fetchStockHistory, timeframeToPeriod } from "@/services/stock-data.service";
import { findSnapshotTicker, formatSnapshotDate } from "@/services/price-snapshot";
import { forecast } from "@/services/forecast.service";
import { calculatePerformanceMetrics } from "@/utils/performance-metrics";
import { useSnapshot } from "@/hooks/use-snapshot";
import type { AnalysisData, StockDataPoint } from "@/types";

type Stage = { step: "prices" } | { step: "training"; days: number };

const Index = () => {
  const [selectedStock, setSelectedStock] = useState<string>("");
  const [timeframe, setTimeframe] = useState<string>("");
  const [stage, setStage] = useState<Stage | null>(null);
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { data: snapshot } = useSnapshot();
  const resultsRef = useRef<HTMLElement>(null);
  const loading = stage !== null;

  // Bring the report into view once it's ready, since the form sits above the fold
  useEffect(() => {
    if (analysisData) resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [analysisData]);

  /**
   * Generate buy/sell signals based on technical analysis
   * Marks every day the price crosses 2% above (buy) or below (sell) its 5-day SMA
   */
  const generateSignals = (priceData: StockDataPoint[]): Array<'buy' | 'sell' | undefined> => {
    const signals: Array<'buy' | 'sell' | undefined> = [];
    const prices = priceData.map(d => d.price);

    // Calculate signals for each data point
    for (let i = 5; i < prices.length; i++) {
      const recent5 = prices.slice(i - 5, i);
      const sma5 = recent5.reduce((a, b) => a + b, 0) / 5; // 5-day moving average
      const currentPrice = prices[i];
      const previousPrice = prices[i - 1];

      // Buy signal: price crosses above SMA5 with 2% threshold
      if (currentPrice > sma5 * 1.02 && previousPrice <= sma5 * 1.02) {
        signals[i] = 'buy';
      }
      // Sell signal: price crosses below SMA5 with 2% threshold
      else if (currentPrice < sma5 * 0.98 && previousPrice >= sma5 * 0.98) {
        signals[i] = 'sell';
      } else {
        signals[i] = undefined;
      }
    }

    return signals;
  };

  /**
   * Main analysis handler: fetches data and runs ML prediction
   */
  const handleAnalyze = async (ticker: string, range: string) => {
    setStage({ step: "prices" });
    setError(null);

    try {
      const historicalData = await fetchStockHistory(ticker, timeframeToPeriod(range));

      // Validate we have data
      if (historicalData.length === 0) {
        throw new Error("No historical data available for this stock");
      }

      // Extract prices and volumes for ML processing
      const prices = historicalData.map(d => d.price);
      const volumes = historicalData.map(d => d.volume);
      const currentPrice = prices[prices.length - 1];

      // Require minimum data points for ML models
      if (prices.length < 20) {
        throw new Error("Insufficient historical data. Please select a longer timeframe.");
      }

      setStage({ step: "training", days: prices.length });
      const prediction = await forecast({ prices, volumes, currentPrice });

      // Generate trading signals for chart visualization
      const signals = generateSignals(historicalData);

      // Format data for chart display
      const priceData = historicalData.map((dataPoint, index) => ({
        date: dataPoint.date,
        price: dataPoint.price,
        signal: signals[index],
        volume: dataPoint.volume,
      }));

      setSelectedStock(ticker);
      setTimeframe(range);
      setAnalysisData({
        priceData,
        prediction,
        metrics: calculatePerformanceMetrics(prices),
      });
    } catch (error) {
      console.error("Analysis error:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to analyze stock data. Please try again.";
      setError(errorMessage);
      setAnalysisData(null);
    } finally {
      setStage(null);
    }
  };

  const name = snapshot && selectedStock ? findSnapshotTicker(snapshot, selectedStock)?.name : undefined;
  const points = analysisData?.priceData ?? [];
  const last = points[points.length - 1]?.price ?? 0;
  const previous = points[points.length - 2]?.price ?? last;
  const change = last - previous;
  const changePct = previous ? (change / previous) * 100 : 0;

  return (
    <div className="min-h-screen">
      {snapshot && <TickerTape tickers={snapshot.tickers} />}
      <Header />

      <main>
        {/* Hero and form */}
        <section className="border-b border-ink/80">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
            <div className="space-y-8">
              <div className="space-y-5">
                <p className="eyebrow">A learning project · not financial advice</p>
                <h1 className="font-serif text-[44px] leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
                  Tomorrow's move, called by <span className="marked italic">three models</span> trained in your tab.
                </h1>
                <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
                  Pick a stock. Flux trains a neural network, a time series net and a ridge regression on its price
                  history with TensorFlow.js, tests them on the most recent days they never saw, then calls the next
                  session up or down.
                </p>
              </div>
              <StockInput onAnalyze={handleAnalyze} loading={loading} mode={PRICE_MODE} snapshot={snapshot} />
            </div>

            <Method />
          </div>
        </section>

        {/* Status, error and report */}
        <section ref={resultsRef} className="mx-auto max-w-6xl scroll-mt-4 px-5 py-10 sm:px-8 sm:py-14">
          {stage && (
            <div className="flex items-center gap-3 border border-ink bg-card px-5 py-4" role="status">
              <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-ink border-r-transparent" />
              <p className="text-sm">
                {stage.step === "prices"
                  ? PRICE_MODE === "snapshot" ? "Reading prices from the snapshot…" : "Fetching live prices…"
                  : `Training three models on ${stage.days} days of prices, in this tab…`}
              </p>
            </div>
          )}

          {error && !loading && (
            <div className="flex gap-3 border border-bearish bg-card px-5 py-4" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-bearish" />
              <div>
                <p className="font-medium">Analysis failed</p>
                <p className="mt-1 text-sm text-muted-foreground">{error}</p>
              </div>
            </div>
          )}

          {analysisData && !loading && (
            <article className="space-y-12">
              <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-ink pb-4">
                <div>
                  <p className="eyebrow">
                    {timeframe} · {points.length} trading days · {points[0]?.date} to {points[points.length - 1]?.date}
                  </p>
                  <h2 className="mt-1 flex flex-wrap items-baseline gap-x-3">
                    <span className="font-mono text-4xl font-semibold tracking-tight">{selectedStock}</span>
                    {name && <span className="font-serif text-3xl italic text-muted-foreground">{name}</span>}
                  </h2>
                </div>
                <div className="sm:text-right">
                  <div className="font-mono text-3xl font-medium tabular">${last.toFixed(2)}</div>
                  <div className={`font-mono text-sm tabular ${change >= 0 ? "text-bullish" : "text-bearish"}`}>
                    {change >= 0 ? "+" : ""}{change.toFixed(2)} ({change >= 0 ? "+" : ""}{changePct.toFixed(2)}%) last session
                  </div>
                </div>
              </header>

              <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-14">
                <PriceChart data={analysisData.priceData} />
                <PredictionPanel prediction={analysisData.prediction} />
              </div>

              <PerformanceMetrics metrics={analysisData.metrics} prediction={analysisData.prediction} />
            </article>
          )}

          {!analysisData && !loading && !error && (
            <p className="text-center font-serif text-2xl italic text-muted-foreground">
              Pick a ticker above. A 1Y run trains in a few seconds.
            </p>
          )}
        </section>

        <section id="limits" className="border-t border-ink/80 bg-card/60">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_2fr] lg:gap-16">
            <h2 className="font-serif text-4xl leading-none">Read this before trusting a call</h2>
            <ul className="grid gap-x-10 gap-y-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
              <li>
                <span className="font-medium text-foreground">The holdout is small.</span> About 46 days on 1Y and 21
                on 6M. Expect results near the always-up baseline; a few points either way is noise, not skill.
              </li>
              <li>
                <span className="font-medium text-foreground">The forecast uses the scored models,</span> so they
                trained on the oldest 80% of the period, not the most recent days.
              </li>
              <li>
                <span className="font-medium text-foreground">The blend weights are fixed by hand</span> (50/30/20),
                not tuned on data.
              </li>
              <li>
                <span className="font-medium text-foreground">
                  {PRICE_MODE === "snapshot" ? "Prices are a snapshot." : "Prices are live."}
                </span>{" "}
                {PRICE_MODE === "snapshot"
                  ? `This site has no server, so it ships daily prices for ${snapshot?.tickers.length ?? "a set of"} tickers through ${snapshot ? formatSnapshotDate(snapshot.asOf) : "the last refresh"}. Run Flux locally to forecast any ticker on live data.`
                  : "The dev server proxies Nasdaq, with Yahoo Finance as a fallback, so any ticker they serve works."}
              </li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink/80">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>Flux is a learning project, not financial advice. Nothing here is a recommendation to buy or sell.</p>
          <p className="font-mono">React · TensorFlow.js · Recharts · MIT</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
