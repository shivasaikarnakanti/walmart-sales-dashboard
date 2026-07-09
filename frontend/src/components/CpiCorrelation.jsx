import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { api, errorMessage } from "../api.js";
import { LoadingCard, ErrorCard } from "./UnemploymentCorrelation.jsx";

export default function CpiCorrelation({ stores }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [selectedStore, setSelectedStore] = useState(stores?.[0]);
  const [series, setSeries] = useState(null);
  const [seriesError, setSeriesError] = useState(null);

  useEffect(() => {
    api
      .cpiCorrelation()
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  useEffect(() => {
    if (!selectedStore) return;
    setSeries(null);
    setSeriesError(null);
    api
      .cpiSeries(selectedStore)
      .then((res) => setSeries(res.series))
      .catch((err) => setSeriesError(errorMessage(err)));
  }, [selectedStore]);

  if (error) return <ErrorCard title="Q4 · CPI vs. weekly sales" error={error} />;
  if (!data) return <LoadingCard title="Q4 · CPI vs. weekly sales" />;

  const chartData = data.stores.map((s) => ({
    store: `#${s.store}`,
    correlation: s.correlation === null ? 0 : Number(s.correlation.toFixed(3)),
  }));

  return (
    <section className="card">
      <p className="eyebrow">Q4</p>
      <h2>How does CPI affect weekly sales, per store?</h2>
      <p className="answer">
        Correlation between the Consumer Price Index and weekly sales,
        computed independently for each store.
      </p>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
          <XAxis dataKey="store" tick={{ fontSize: 10, fill: "var(--paper-dim)" }} interval={0} angle={-60} textAnchor="end" height={70} />
          <YAxis tick={{ fontSize: 11, fill: "var(--paper-dim)" }} />
          <ReferenceLine y={0} stroke="var(--paper-dim)" />
          <Tooltip contentStyle={{ background: "var(--ink)", border: "1px solid var(--line)", fontFamily: "var(--font-mono)", fontSize: 12 }} />
          <Bar dataKey="correlation">
            {chartData.map((entry, idx) => (
              <Cell key={idx} fill={entry.correlation < 0 ? "var(--red)" : "var(--green)"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <div style={{ marginTop: 24 }}>
        <label style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--paper-dim)", marginRight: 10 }}>
          Inspect store:
        </label>
        <select value={selectedStore} onChange={(e) => setSelectedStore(Number(e.target.value))}>
          {stores.map((s) => (
            <option key={s} value={s}>
              Store #{s}
            </option>
          ))}
        </select>

        {seriesError && <div className="error-banner" style={{ marginTop: 12 }}>{seriesError}</div>}
        {series && (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={series}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--paper-dim)" }} minTickGap={40} />
              <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "var(--paper-dim)" }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: "var(--paper-dim)" }} />
              <Tooltip contentStyle={{ background: "var(--ink)", border: "1px solid var(--line)", fontFamily: "var(--font-mono)", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontFamily: "var(--font-mono)", fontSize: 12 }} />
              <Line yAxisId="left" type="monotone" dataKey="cpi" stroke="var(--amber)" dot={false} name="CPI" />
              <Line yAxisId="right" type="monotone" dataKey="weekly_sales" stroke="var(--green)" dot={false} name="Weekly Sales" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
