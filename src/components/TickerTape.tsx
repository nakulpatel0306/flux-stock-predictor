import type { SnapshotTicker } from "@/services/price-snapshot";

interface TickerTapeProps {
  tickers: SnapshotTicker[];
}

const TapeItems = ({ tickers }: TickerTapeProps) => (
  <>
    {tickers.map((ticker) => {
      const up = ticker.change >= 0;
      return (
        <span key={ticker.symbol} className="flex shrink-0 items-baseline gap-2 px-5">
          <span className="font-medium text-paper">{ticker.symbol}</span>
          <span className="text-paper/70">{ticker.close.toFixed(2)}</span>
          <span className={up ? "text-[#7fd1a5]" : "text-[#f39a86]"}>
            {up ? "▲" : "▼"} {Math.abs(ticker.change).toFixed(2)}%
          </span>
        </span>
      );
    })}
  </>
);

/** Last close of every snapshot ticker, scrolling like an exchange board */
const TickerTape = ({ tickers }: TickerTapeProps) => {
  if (tickers.length === 0) return null;
  return (
    <div className="group overflow-hidden bg-ink py-2 font-mono text-xs tabular">
      {/* Two copies side by side so the loop wraps without a gap */}
      <div className="flex w-max animate-tape group-hover:[animation-play-state:paused]">
        <div className="flex">
          <TapeItems tickers={tickers} />
        </div>
        <div className="flex" aria-hidden="true">
          <TapeItems tickers={tickers} />
        </div>
      </div>
    </div>
  );
};

export default TickerTape;
