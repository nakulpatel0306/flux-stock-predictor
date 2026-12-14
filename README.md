# Flux - Next-Day Stock Forecasts Trained In Your Browser

A browser-based stock forecasting experiment. Pick a ticker and it pulls daily price history from Nasdaq (or Yahoo Finance as a fallback), trains three small TensorFlow.js models on that history right in the browser, and blends them into a next-day up/down call with an expected return. It scores the models on the most recent days they never trained on and shows a chart and risk stats for the period.

**Live at [nakulpatel0306.github.io/flux-stock-predictor](https://nakulpatel0306.github.io/flux-stock-predictor/)**, on a price snapshot of 20 well-known tickers. Run it locally to forecast any ticker on live data.

![Flux landing page: the headline, ticker form, snapshot tickers and the method card](docs/screenshots/landing.png)

![A 1Y forecast for AAPL: price chart with crossover markers, the next-session call, holdout test and risk stats](docs/screenshots/forecast.png)

## At a Glance

- **Stack:** React 18, TypeScript, Vite, TensorFlow.js, Recharts, Tailwind CSS, shadcn/ui
- **Data:** Nasdaq historical quotes API, with the Yahoo Finance chart API as a fallback (daily OHLCV), no API key. The live site reads a committed snapshot of the same data
- **State:** Complete. A learning project, not financial advice

## Features

- **Any ticker** Nasdaq or Yahoo Finance serves when run locally, over 1M, 3M, 6M or 1Y of daily data: US stocks and ETFs (AAPL, SPY), share classes (BRK.B, BRK-B or BRK/B) and non-US listings with a Yahoo exchange suffix (SHOP.TO). The live site covers the 20 tickers in its snapshot
- **Three models trained on demand:** a neural network, a time series network and a ridge regression, each fit fresh on the stock you pick
- **Ensemble forecast:** a weighted blend giving next-day direction, its probability and an expected return
- **Holdout evaluation:** accuracy, precision and recall of the models' direction calls on the most recent days, which they never trained on, next to an always-up baseline
- **Technical indicators** as model features: SMA (5, 20, 50), EMA, RSI, MACD, volatility and momentum
- **Risk stats** for the period: Sharpe ratio, CAGR, max drawdown and share of up days
- **Price chart** with buy and sell markers on every day the price crosses 2% above or below its 5-day average

## How It Works

1. Fetch daily price history for the chosen ticker and timeframe
2. For each day from day 20 on, compute 8 indicator features from the prices up to that day, and label it with the next day's return
3. Split the days in time order: the oldest 80% train the models, the newest 20% are held out
4. Train all three models on the training days, in the browser; each outputs a probability that the next close is higher
5. Blend the three probabilities with fixed weights, score the blend's up/down calls on the held-out days, and forecast the next day from the latest one
6. Chart the history and compute risk stats for the period

| Model | Approach | Ensemble weight |
|---|---|---|
| Neural network | Multi-layer perceptron with dropout, classifying next-day up or down from the 8 standardized indicators | 50% |
| Time series | Dense network on the last 10 daily returns, predicting the next return | 30% |
| Regression | Linear model with L2 (ridge) regularization on the same 8 indicators, predicting the next return | 20% |

The two return models are trained on standardized returns and de-normalized afterwards. Their forecast becomes an up probability by comparing it with their own training error, so a forecast that is small next to that error lands near 50%.

**Expected return** is not a raw model output. It is the blended up probability applied to the stock's average up day and average down day over the last 60 sessions, so it stays within the size of moves the stock actually makes. **Confidence** is low unless the blend beat the always-up baseline on at least 20 held-out days and all three models agree on the direction; it is then medium or high depending on how far the probability is from 50%.

Weights are seeded and batches unshuffled, so the same price history always trains to the same models. With fewer than 50 data points (the 1M timeframe), the models are skipped and a rule-based score from the same indicators is used instead, shown at low confidence with no holdout results. More design detail is in [ARCHITECTURE.md](./ARCHITECTURE.md).

## Limitations

- The holdout is small: about 46 days on 1Y and 21 on 6M. On 3M only about 9 days can be held out, so the app shows no accuracy for it. Expect results near the always-up baseline; a few points either way is noise, not skill
- The forecast uses the same models that were scored on the holdout, so it is trained on the oldest 80% of the period, not the most recent days
- The ensemble weights are fixed by hand, not tuned on data
- Training runs on TensorFlow.js's CPU backend in a Web Worker: for models this small it is several times faster than WebGL, and the page stays responsive while it runs
- Neither data source allows direct browser requests (no CORS), so live prices need the proxy in `bun run dev`. Nasdaq is tried first because Yahoo Finance often rate limits unauthenticated requests
- A production build (the live site, `bun run preview`) has no proxy, so it reads the snapshot in `public/snapshot`: a year of daily prices for 20 tickers, frozen at the date it was taken and shown in the app. Other tickers get a clear error pointing to the local version
- Nasdaq covers US-listed stocks and ETFs; non-US listings (SHOP.TO) and anything else depend on Yahoo Finance being reachable

## Project Structure

```
src/
├── components/          # Ticker input, price chart, prediction panel, metrics (ui/ is shadcn/ui)
├── features/
│   ├── technical-indicators.ts  # SMA, EMA, RSI, MACD, volatility
│   └── feature-engineering.ts   # The 8 normalized model features
├── models/
│   ├── dataset.ts               # Samples, time-ordered holdout split, scoring
│   ├── neural-network.model.ts  # Up/down classifier
│   ├── time-series.model.ts     # Next-return regressor on return windows
│   ├── regression.model.ts      # Ridge regression on indicators
│   ├── ensemble.model.ts        # Trains the three, blends, scores the holdout
│   └── index.ts                 # Entry point
├── services/
│   ├── price-sources.ts         # Nasdaq and Yahoo endpoints and response parsers
│   ├── stock-data.service.ts    # Live prices via the dev proxy, or the snapshot in production
│   ├── price-snapshot.ts        # Reads the static price snapshot
│   ├── ticker.ts                # Ticker validation and per-source symbol formats
│   ├── ml.service.ts            # Runs the models, or the rule-based fallback
│   └── forecast.service.ts      # Runs ml.service in a Web Worker
├── workers/
│   └── forecast.worker.ts       # Trains the ensemble off the main thread, on the CPU backend
├── utils/               # Risk stats and trade counting
├── pages/               # Main page and 404
├── hooks/, lib/, types/ # Shared helpers and TypeScript types
└── main.tsx
scripts/
└── snapshot.ts          # Writes the price snapshot to public/snapshot
```

## Running Locally

1. Clone the repo and install dependencies with [Bun](https://bun.sh):
   ```bash
   git clone https://github.com/nakulpatel0306/flux-stock-predictor.git
   cd flux-stock-predictor
   bun install
   ```
2. Start the dev server and open `http://localhost:8080`. It fetches live prices for any ticker:
   ```bash
   bun run dev
   ```
3. Build for production with `bun run build`. The build reads the price snapshot, as the live site does; `bun run preview` serves it.

### Refreshing the snapshot

```bash
bun run snapshot
```

This fetches a year of daily prices for the tickers listed in `scripts/snapshot.ts` and rewrites `public/snapshot`. It writes nothing unless every ticker succeeds, and leaves out the current day, since its close isn't final yet. Commit the result; pushing to `main` redeploys the site through `.github/workflows/pages.yml`. The workflow doesn't refresh prices itself because Nasdaq and Yahoo often turn away requests from cloud runners.

## Notes

- Models train each time you analyze a ticker, so an analysis takes several seconds
- On a phone the report stacks into one column:

  <img src="docs/screenshots/phone.png" alt="The AAPL forecast on a 390px wide phone screen" width="300">
- Use 3M or longer to get the trained models (they need 50+ data points), and 6M or 1Y to get holdout results

## License

MIT, see [LICENSE](LICENSE).
