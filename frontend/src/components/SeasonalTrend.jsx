import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { api, errorMessage } from "../api.js";
import { LoadingCard, ErrorCard } from "./UnemploymentCorrelation.jsx";

function merge(observed, trend, seasonal) {
  const map = new Map();
  observed.forEach((p) => map.set(p.date, { date: p.date, observed: p.value }));
  trend.forEach((p) => {
    const row = map.get(p.date) || { date: p.date };
    row.trend = p.value;
    map.set(p.date, row);
  });
  seasonal.forEach((p) => {
    const row = map.get(p.date) || { date: p.date };
    row.seasonal = p.value;
    map.set(p.date, row);
  });
  return Array.from(map.values());
}

export default function SeasonalTrend() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .seasonalDecompose()
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <ErrorCard title="Q2 · Seasonal trend" error={error} />;
  if (!data) return <LoadingCard title="Q2 · Seasonal trend" />;

  const combined = merge(data.observed, data.trend, data.seasonal);

  return (
    <section className="card">
      <p className="eyebrow">Q2</p>
      <h2>Is there a seasonal trend in weekly sales?</h2>
      <p className="answer">
        Weekly sales decomposed into trend and seasonal components. Watch for
        recurring spikes around November–December — the holiday shopping
        season is the usual driver of seasonal peaks in retail sales data
        like this.
      </p>
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={combined}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
          <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--paper-dim)" }} minTickGap={40} />
          <YAxis tick={{ fontSize: 11, fill: "var(--paper-dim)" }} />
          <Tooltip contentStyle={{ background: "var(--ink)", border: "1px solid var(--line)", fontFamily: "var(--font-mono)", fontSize: 12 }} />
          <Line type="monotone" dataKey="observed" stroke="var(--paper-dim)" dot={false} name="Observed" />
          <Line type="monotone" dataKey="trend" stroke="var(--amber)" strokeWidth={2} dot={false} name="Trend" />
        </LineChart>
      </ResponsiveContainer>

      <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--paper-dim)", marginTop: 16 }}>
        Seasonal component (deviation from trend):
      </p>
      <ResponsiveContainer width="100%" height={160}>
        <LineChart data={combined}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
          <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--paper-dim)" }} minTickGap={40} />
          <YAxis tick={{ fontSize: 11, fill: "var(--paper-dim)" }} />
          <Tooltip contentStyle={{ background: "var(--ink)", border: "1px solid var(--line)", fontFamily: "var(--font-mono)", fontSize: 12 }} />
          <Line type="monotone" dataKey="seasonal" stroke="var(--green)" dot={false} name="Seasonal" />
        </LineChart>
      </ResponsiveContainer>
    </section>
  );
}
