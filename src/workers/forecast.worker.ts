/**
 * Forecast Worker
 * Trains the ensemble off the main thread so the page stays responsive while it runs
 */

import * as tf from '@tensorflow/tfjs';
import { predictStock } from '@/services/ml.service';

export type ForecastRequest = { prices: number[]; volumes: number[]; currentPrice: number };

// These models are a few hundred weights trained on a few hundred rows: WebGL spends far
// longer dispatching and reading back each tiny op than the CPU takes to just do the math
const ready = tf.setBackend('cpu').then(() => tf.ready());

self.onmessage = async ({ data }: MessageEvent<ForecastRequest>) => {
  try {
    await ready;
    self.postMessage({ prediction: await predictStock(data.prices, data.volumes, data.currentPrice) });
  } catch (error) {
    self.postMessage({ message: error instanceof Error ? error.message : 'Forecast failed' });
  }
};
