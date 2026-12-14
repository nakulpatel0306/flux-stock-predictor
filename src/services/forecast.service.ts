/**
 * Forecast Service - runs the ensemble in a Web Worker
 * A fresh worker per forecast, so its memory goes back as soon as the call settles
 */

import type { PredictionResult } from '@/types';
import type { ForecastRequest } from '@/workers/forecast.worker';

type ForecastReply = { prediction: PredictionResult } | { message: string };

export function forecast(request: ForecastRequest): Promise<PredictionResult> {
  const worker = new Worker(new URL('../workers/forecast.worker.ts', import.meta.url), { type: 'module' });

  return new Promise<PredictionResult>((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<ForecastReply>) => {
      // `in` narrows the reply even without strictNullChecks, which this project leaves off
      if ('prediction' in data) resolve(data.prediction);
      else reject(new Error(data.message));
    };
    worker.onerror = event => reject(new Error(event.message || 'The forecast worker failed to start'));
    worker.postMessage(request);
  }).finally(() => worker.terminate());
}
