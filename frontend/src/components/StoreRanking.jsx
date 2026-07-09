import { useEffect, useState } from "react";
import { api, errorMessage } from "../api.js";
import { LoadingCard, ErrorCard } from "./UnemploymentCorrelation.jsx";

function formatMoney(v) {
  return v.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

export default function StoreRanking() {
  const [ranking, setRanking] = useState(null);
  const [bestWorst, setBestWorst] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([api.storeRanking(), api.bestWorst()])
      .then(([r, bw]) => {
        setRanking(r);
        setBestWorst(bw);
      })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <ErrorCard title="Q5 & Q6 · Store rankings" error={error} />;
  if (!ranking || !bestWorst) return <LoadingCard title="Q5 & Q6 · Store rankings" />;

  const top10 = ranking.stores.slice(0, 10);

  return (
    <section className="card">
      <p className="eyebrow">Q5 &amp; Q6</p>
      <h2>Top performers, and the gap to the worst</h2>
      <p className="answer">
        Total historical sales by store, ranked highest to lowest. Store{" "}
        <strong>#{bestWorst.best.store}</strong> leads; store{" "}
        <strong>#{bestWorst.worst.store}</strong> trails by{" "}
        <strong>${formatMoney(bestWorst.difference)}</strong>.
      </p>

      <div className="grid-2">
        <div className="receipt">
          <div className="receipt-title">TOP 10 STORES</div>
          <div className="receipt-sub">By total weekly sales</div>
          <hr className="receipt-divider" />
          {top10.map((s, idx) => (
            <div key={s.store} className={`receipt-row ${idx === 0 ? "rank-1" : ""}`}>
              <span>
                <span className="rank">{String(idx + 1).padStart(2, "0")}</span>
                Store #{s.store}
              </span>
              <span>${formatMoney(s.total_sales)}</span>
            </div>
          ))}
          <hr className="receipt-divider" />
          <div className="receipt-total">
            <span>SPREAD</span>
            <span>${formatMoney(bestWorst.difference)}</span>
          </div>
        </div>

        <div>
          <div className="stat-row" style={{ flexDirection: "column", gap: 20 }}>
            <div className="stat">
              <div className="label">Best store</div>
              <div className="value">#{bestWorst.best.store}</div>
              <div className="loading-line">${formatMoney(bestWorst.best.total_sales)} total</div>
            </div>
            <div className="stat">
              <div className="label">Worst store</div>
              <div className="value">#{bestWorst.worst.store}</div>
              <div className="loading-line">${formatMoney(bestWorst.worst.total_sales)} total</div>
            </div>
            <div className="stat">
              <div className="label">Difference</div>
              <div className="value" style={{ color: "var(--amber)" }}>
                ${formatMoney(bestWorst.difference)}
              </div>
              <div className="loading-line">
                {((bestWorst.difference / bestWorst.best.total_sales) * 100).toFixed(1)}% of the top store's sales
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
