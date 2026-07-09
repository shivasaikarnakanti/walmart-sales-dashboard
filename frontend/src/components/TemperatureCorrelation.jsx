import { useEffect, useState } from "react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { api, errorMessage } from "../api.js";
import { LoadingCard, ErrorCard } from "./UnemploymentCorrelation.jsx";

export default function TemperatureCorrelation() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .temperatureCorrelation()
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <ErrorCard title="Q3 · Temperature vs. weekly sales" error={error} />;
  if (!data) return <LoadingCard title="Q3 · Temperature vs. weekly sales" />;

  const corr = data.correlation;
  const verdict =
    corr === null
      ? "no clear relationship"
      : Math.abs(corr) < 0.1
      ? "essentially no relationship"
      : corr < 0
      ? "a mild negative relationship"
      : "a mild positive relationship";

  return (
    <section className="card">
      <p className="eyebrow">Q3</p>
      <h2>Does temperature affect weekly sales?</h2>
      <p className="answer">
        Correlation coefficient: <strong>{corr === null ? "n/a" : corr.toFixed(3)}</strong>
        {" — "}
        {verdict}. In practice this means temperature alone is a weak
        predictor of weekly sales for this dataset.
      </p>
      <ResponsiveContainer width="100%" height={280}>
        <ScatterChart>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
          <XAxis
            dataKey="temperature"
            name="Temperature"
            tick={{ fontSize: 11, fill: "var(--paper-dim)" }}
            label={{ value: "Temperature", position: "insideBottom", offset: -5, fill: "var(--paper-dim)", fontSize: 11 }}
          />
          <YAxis
            dataKey="weekly_sales"
            name="Weekly Sales"
            tick={{ fontSize: 11, fill: "var(--paper-dim)" }}
          />
          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
            contentStyle={{ background: "var(--ink)", border: "1px solid var(--line)", fontFamily: "var(--font-mono)", fontSize: 12 }}
          />
          <Scatter data={data.sample_points} fill="var(--amber)" opacity={0.6} />
        </ScatterChart>
      </ResponsiveContainer>
    </section>
  );
}
