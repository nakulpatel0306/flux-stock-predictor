// Saves a year of daily prices for a fixed set of tickers into public/snapshot, so the
// GitHub Pages build can run without the dev server's proxy. Rerun to refresh: bun run snapshot
import { mkdir, rm } from 'node:fs/promises';
import { PRICE_SOURCES } from '../src/services/price-sources.ts';
import type { SnapshotFile, SnapshotManifest } from '../src/services/price-snapshot.ts';
import type { PriceBar } from '../src/types/index.ts';

const OUT_DIR = 'public/snapshot';

// Both sources turn away clients that don't look like a browser
const BROWSER_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

// Yahoo form, as the app looks them up
const TICKERS: [symbol: string, name: string][] = [
  ['AAPL', 'Apple'],
  ['MSFT', 'Microsoft'],
  ['NVDA', 'Nvidia'],
  ['GOOGL', 'Alphabet'],
  ['AMZN', 'Amazon'],
  ['META', 'Meta Platforms'],
  ['TSLA', 'Tesla'],
  ['NFLX', 'Netflix'],
  ['AMD', 'AMD'],
  ['BRK-B', 'Berkshire Hathaway'],
  ['JPM', 'JPMorgan Chase'],
  ['V', 'Visa'],
  ['KO', 'Coca-Cola'],
  ['DIS', 'Disney'],
  ['COST', 'Costco'],
  ['XOM', 'Exxon Mobil'],
  ['SPY', 'S&P 500 ETF'],
  ['QQQ', 'Nasdaq-100 ETF'],
  ['SHOP.TO', 'Shopify (TSX)'],
  ['RY.TO', 'Royal Bank of Canada'],
];

const round = (value: number) => Math.round(value * 10_000) / 10_000;

// Yahoo includes the session in progress, whose "close" is just the latest trade; leaving
// out today keeps every bar a finished day, at the cost of today's once the market closes
const today = new Date().toLocaleDateString('en-CA');

async function fetchBars(symbol: string): Promise<{ source: string; bars: PriceBar[] }> {
  const failures: string[] = [];
  for (const source of PRICE_SOURCES) {
    for (const path of source.paths(symbol, '1y')) {
      try {
        const response = await fetch(source.origin + path, {
          headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
          signal: AbortSignal.timeout(15_000),
        });
        const bars = source.parse(JSON.parse(await response.text())).filter((bar) => bar.day < today);
        if (bars.length > 0) return { source: source.name, bars };
      } catch (error) {
        failures.push(`${source.name}: ${(error as Error).message}`);
      }
    }
  }
  throw new Error(`${symbol}: ${failures.join('; ') || 'no price rows'}`);
}

// Everything is fetched before anything is written, so a failed run leaves the last snapshot intact
const files: SnapshotFile[] = [];
const failed: string[] = [];
for (const [symbol] of TICKERS) {
  try {
    const { source, bars } = await fetchBars(symbol);
    files.push({
      symbol,
      source,
      bars: bars.map((bar) => ({
        day: bar.day,
        open: round(bar.open),
        high: round(bar.high),
        low: round(bar.low),
        close: round(bar.close),
        volume: Math.round(bar.volume),
      })),
    });
    console.log(`${symbol}: ${bars.length} days from ${source}, last ${bars[bars.length - 1].day}`);
  } catch (error) {
    failed.push((error as Error).message);
  }
}

if (failed.length > 0) {
  console.error(`Snapshot not written, ${failed.length} ticker(s) failed:\n${failed.join('\n')}`);
  process.exit(1);
}

const manifest: SnapshotManifest = {
  asOf: files.map((file) => file.bars[file.bars.length - 1].day).sort().at(-1)!,
  tickers: files.map((file) => {
    const [previous, last] = file.bars.slice(-2);
    return {
      symbol: file.symbol,
      name: TICKERS.find(([symbol]) => symbol === file.symbol)![1],
      close: last.close,
      change: round(((last.close - previous.close) / previous.close) * 100),
    };
  }),
};

await rm(OUT_DIR, { recursive: true, force: true });
await mkdir(OUT_DIR, { recursive: true });
for (const file of files) {
  await Bun.write(`${OUT_DIR}/${file.symbol}.json`, JSON.stringify(file));
}
await Bun.write(`${OUT_DIR}/manifest.json`, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Saved ${files.length} tickers through ${manifest.asOf} to ${OUT_DIR}`);
