/**
 * Price Snapshot
 * A static copy of a year of daily prices for a fixed set of tickers, written to
 * public/snapshot by scripts/snapshot.ts. The GitHub Pages build has no proxy to reach
 * the price sources, so it reads this instead.
 */

import type { PriceBar } from '@/types';
import { yahooSymbol } from './ticker';

export interface SnapshotTicker {
  /** Yahoo form (BRK-B, SHOP.TO), which is also the file name */
  symbol: string;
  name: string;
  close: number;
  /** Last session's change, in percent */
  change: number;
}

export interface SnapshotManifest {
  /** Last trading day in the snapshot, YYYY-MM-DD */
  asOf: string;
  tickers: SnapshotTicker[];
}

export interface SnapshotFile {
  symbol: string;
  source: string;
  bars: PriceBar[];
}

const SNAPSHOT_URL = `${import.meta.env.BASE_URL}snapshot`;

let manifest: Promise<SnapshotManifest> | null = null;

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.json();
}

/** Fetched once and shared: the ticker tape, the picker and every analysis read it */
export function loadSnapshotManifest(): Promise<SnapshotManifest> {
  manifest ??= getJson<SnapshotManifest>(`${SNAPSHOT_URL}/manifest.json`).catch((error) => {
    manifest = null;
    throw error;
  });
  return manifest;
}

/** The snapshot entry for a normalized ticker, matching BRK.B, BRK-B and BRK/B alike */
export function findSnapshotTicker(snapshot: SnapshotManifest, ticker: string): SnapshotTicker | undefined {
  const symbol = yahooSymbol(ticker);
  return snapshot.tickers.find((entry) => entry.symbol === symbol);
}

export async function loadSnapshotBars(symbol: string): Promise<PriceBar[]> {
  const file = await getJson<SnapshotFile>(`${SNAPSHOT_URL}/${encodeURIComponent(symbol)}.json`);
  return file.bars;
}

/** "Dec 11, 2026" */
export function formatSnapshotDate(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
