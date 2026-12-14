const STEPS = [
  { title: "Features", body: "Eight indicators per day from the prices up to it: SMAs, EMA, RSI, MACD, volatility, momentum." },
  { title: "Split", body: "Oldest 80% of days train the models. The newest 20% are held out, in time order." },
  { title: "Train", body: "Three models fit in your browser with seeded weights, so the same history gives the same call." },
  { title: "Blend", body: "Their up probabilities are averaged, scored on the held-out days, then used on the latest one." },
];

const MODELS = [
  { name: "Neural network", input: "8 indicators", weight: 50 },
  { name: "Time series", input: "last 10 returns", weight: 30 },
  { name: "Ridge regression", input: "8 indicators", weight: 20 },
];

const Method = () => (
  <aside id="method" className="scroll-mt-6 self-start border border-ink bg-card shadow-[6px_6px_0_hsl(var(--ink))]">
    <div className="flex items-baseline justify-between border-b border-ink px-5 py-3">
      <h2 className="font-serif text-2xl">Method</h2>
      <span className="eyebrow">How a call is made</span>
    </div>

    <ol className="divide-y divide-rule">
      {STEPS.map((step, i) => (
        <li key={step.title} className="flex gap-4 px-5 py-3">
          <span className="font-mono text-xs font-medium text-muted-foreground">0{i + 1}</span>
          <p className="text-sm leading-relaxed">
            <span className="font-medium">{step.title}.</span>{" "}
            <span className="text-muted-foreground">{step.body}</span>
          </p>
        </li>
      ))}
    </ol>

    <div className="border-t border-ink px-5 py-4">
      <p className="eyebrow mb-3">The ensemble</p>
      <div className="space-y-2.5">
        {MODELS.map((model) => (
          <div key={model.name} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1">
            <span className="text-sm">
              {model.name} <span className="text-muted-foreground">· {model.input}</span>
            </span>
            <span className="font-mono text-sm font-medium tabular">{model.weight}%</span>
            <div className="col-span-2 h-1.5 bg-secondary">
              <div className="h-full bg-ink" style={{ width: `${model.weight * 2}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  </aside>
);

export default Method;
