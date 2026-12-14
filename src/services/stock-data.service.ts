/**
 * Stock Data Service
 * Fetches daily price history. The dev server proxies live requests to the sources,
 * falling back from Nasdaq to Yahoo; a production build has no proxy, so it reads
 * the price snapshot that ships with it.
 */

import type { HistoryPeriod, PriceBar, StockDataPoint } from '@/types';
import { PRICE_SOURCES, SymbolNotFoundError, periodStart, toDataPoint, type PriceSource } from './price-sources';
import { findSnapshotTicker, formatSnapshotDate, loadSnapshotBars, loadSnapshotManifest } from './price-snapshot';
import { TICKER_HINT, normalizeTicker } from './ticker';

const REQUEST_TIMEOUT_MS = 8000;

export type PriceMode = 'live' | 'snapshot';

export const PRICE_MODE: PriceMode = import.meta.env.DEV ? 'live' : 'snapshot';

export class PriceDataUnavailableError extends Error {}

type Attempt = PriceBar[] | 'not-found';

/** Fetch and JSON-parse, ignoring HTTP status: sources report bad tickers in error bodies */
async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`HTTP ${response.status}`);
  }
}

async function attempt(source: PriceSource, path: string): Promise<Attempt> {
  try {
    const bars = source.parse(await fetchJson(`${source.proxyPrefix}${path}`));
    if (bars.length === 0) throw new Error('no price rows');
    return bars;
  } catch (error) {
    if (error instanceof SymbolNotFoundError) return 'not-found';
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`${source.name}: ${reason}`);
  }
}

/** Resolves with price bars, or null if every path says the ticker doesn't exist */
async function fetchFromSource(
  source: PriceSource,
  symbol: string,
  period: HistoryPeriod,
  failures: string[]
): Promise<PriceBar[] | null> {
  let notFound = true;

  for (const path of source.paths(symbol, period)) {
    try {
      const result = await attempt(source, path);
      if (result !== 'not-found') return result;
    } catch (error) {
      failures.push((error as Error).message);
      notFound = false;
    }
  }

  return notFound ? null : [];
}

async function fetchLive(ticker: string, period: HistoryPeriod): Promise<PriceBar[]> {
  const failures: string[] = [];
  const rejectedBy: string[] = [];
  const unreachable: string[] = [];

  for (const source of PRICE_SOURCES) {
    const bars = await fetchFromSource(source, ticker, period, failures);
    if (bars === null) {
      rejectedBy.push(source.name);
    } else if (bars.length > 0) {
      return bars;
    } else {
      unreachable.push(source.name);
    }
  }

  if (unreachable.length === 0) {
    throw new SymbolNotFoundError(`No price history found for "${ticker}". Check the ticker symbol.`);
  }

  console.warn(`Price history fetch failed for ${ticker}:\n${failures.join('\n')}`);
  const rejected = rejectedBy.length > 0 ? ` ${rejectedBy.join(' and ')} had no data for it, and` : '';
  throw new PriceDataUnavailableError(
    `Couldn't load price history for ${ticker}.${rejected} ${unreachable.join(' and ')} ` +
      `${unreachable.length > 1 ? 'are' : 'is'} unreachable or rate limiting right now. ` +
      `Wait a minute and try again.`
  );
}

async function fetchSnapshot(ticker: string, period: HistoryPeriod): Promise<PriceBar[]> {
  const snapshot = await loadSnapshotManifest().catch(() => {
    throw new PriceDataUnavailableError("Couldn't load the price snapshot. Reload the page and try again.");
  });
  const entry = findSnapshotTicker(snapshot, ticker);
  if (!entry) {
    throw new SymbolNotFoundError(
      `${ticker} isn't in this site's price snapshot, which covers ${snapshot.tickers.length} tickers through ` +
        `${formatSnapshotDate(snapshot.asOf)}. Pick one of those, or run Flux locally to forecast any ticker.`
    );
  }
  const from = periodStart(period, new Date(snapshot.asOf));
  const bars = await loadSnapshotBars(entry.symbol);
  return bars.filter((bar) => bar.day >= from);
}

/**
 * Fetch daily price history, oldest first.
 * Throws SymbolNotFoundError if the ticker doesn't exist (or isn't in the snapshot), and
 * PriceDataUnavailableError if no source could be reached.
 */
export async function fetchStockHistory(
  symbol: string,
  period: HistoryPeriod
): Promise<StockDataPoint[]> {
  const ticker = normalizeTicker(symbol);
  if (!ticker) {
    throw new SymbolNotFoundError(`"${symbol.trim()}" isn't a ticker symbol. ${TICKER_HINT}.`);
  }
  const bars = PRICE_MODE === 'live' ? await fetchLive(ticker, period) : await fetchSnapshot(ticker, period);
  return bars.map(toDataPoint);
}

/**
 * Convert timeframe string to a history period
 */
export function timeframeToPeriod(timeframe: string): HistoryPeriod {
  const mapping: Record<string, HistoryPeriod> = {
    '1M': '1mo',
    '3M': '3mo',
    '6M': '6mo',
    '1Y': '1y',
  };
  return mapping[timeframe] || '1mo';
}
