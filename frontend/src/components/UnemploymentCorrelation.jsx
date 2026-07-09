import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { api, errorMessage } from "../api.js";

export default function UnemploymentCorrelation() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .unemploymentCorrelation()
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <ErrorCard title="Q1 · Unemployment vs. weekly sales" error={error} />;
  if (!data) return <LoadingCard title="Q1 · Unemployment vs. weekly sales" />;

  const chartData = data.stores.map((s) => ({
    store: `#${s.store}`,
    correlation: s.correlation === null ? 0 : Number(s.correlation.toFixed(3)),
  }));

  const worst = data.worst_store;

  return (
    <section className="card">
      <p className="eyebrow">Q1</p>
      <h2>Does unemployment affect weekly sales?</h2>
      <p className="answer">
        Correlation between weekly sales and the local unemployment rate,
        computed per store. Negative bars mean sales fall as unemployment
        rises. {worst && (
          <>
            Store <strong>#{worst.store}</strong> shows the strongest negative
            correlation ({worst.correlation.toFixed(3)}) — it's the most
            exposed to unemployment swings.
          </>
        )}
      </p>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
          <XAxis dataKey="store" tick={{ fontSize: 10, fill: "var(--paper-dim)" }} interval={0} angle={-60} textAnchor="end" height={70} />
          <YAxis tick={{ fontSize: 11, fill: "var(--paper-dim)" }} />
          <ReferenceLine y={0} stroke="var(--paper-dim)" />
          <Tooltip
            contentStyle={{ background: "var(--ink)", border: "1px solid var(--line)", fontFamily: "var(--font-mono)", fontSize: 12 }}
          />
          <Bar dataKey="correlation">
            {chartData.map((entry, idx) => (
              <Cell key={idx} fill={entry.correlation < 0 ? "var(--red)" : "var(--green)"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </section>
  );
}

export function LoadingCard({ title }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <p className="loading-line">Crunching the numbers…</p>
    </section>
  );
}

export function ErrorCard({ title, error }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <div className="error-banner">{error}</div>
    </section>
  );
}
