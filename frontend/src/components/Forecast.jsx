import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { api, errorMessage } from "../api.js";
import { ErrorCard } from "./UnemploymentCorrelation.jsx";

export default function Forecast({ stores }) {
  const [selectedStore, setSelectedStore] = useState(stores?.[0]);
  const [periods, setPeriods] = useState(12);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedStore) return;
    setLoading(true);
    setError(null);
    api
      .forecast(selectedStore, periods)
      .then(setData)
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [selectedStore, periods]);

  const combined =
    data &&
    [
      ...data.history.map((p) => ({ date: p.date, actual: p.value })),
      ...data.forecast.map((p) => ({ date: p.date, forecast: p.value })),
    ];

  return (
    <section className="card">
      <p className="eyebrow">Bonus</p>
      <h2>Forecast future weekly sales</h2>
      <p className="answer">
        Exponential Smoothing (additive trend) projected forward from each
        store's weekly sales history.
      </p>

      <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap", marginBottom: 16 }}>
        <div>
          <label style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--paper-dim)", marginRight: 8 }}>
            Store:
          </label>
          <select value={selectedStore} onChange={(e) => setSelectedStore(Number(e.target.value))}>
            {stores.map((s) => (
              <option key={s} value={s}>
                Store #{s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--paper-dim)", marginRight: 8 }}>
            Weeks ahead:
          </label>
          <select value={periods} onChange={(e) => setPeriods(Number(e.target.value))}>
            {[4, 8, 12, 26, 52].map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {loading && <p className="loading-line">Fitting the model…</p>}

      {combined && !loading && (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={combined}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--paper-dim)" }} minTickGap={40} />
            <YAxis tick={{ fontSize: 11, fill: "var(--paper-dim)" }} />
            <Tooltip contentStyle={{ background: "var(--ink)", border: "1px solid var(--line)", fontFamily: "var(--font-mono)", fontSize: 12 }} />
            <Legend wrapperStyle={{ fontFamily: "var(--font-mono)", fontSize: 12 }} />
            <Line type="monotone" dataKey="actual" stroke="var(--paper-dim)" dot={false} name="Actual" connectNulls />
            <Line type="monotone" dataKey="forecast" stroke="var(--amber)" strokeWidth={2} dot={false} name="Forecast" connectNulls />
          </LineChart>
        </ResponsiveContainer>
      )}
    </section>
  );
}
