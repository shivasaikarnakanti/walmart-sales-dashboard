import { useState } from "react";
import FileUpload from "./components/FileUpload.jsx";
import UnemploymentCorrelation from "./components/UnemploymentCorrelation.jsx";
import SeasonalTrend from "./components/SeasonalTrend.jsx";
import TemperatureCorrelation from "./components/TemperatureCorrelation.jsx";
import CpiCorrelation from "./components/CpiCorrelation.jsx";
import StoreRanking from "./components/StoreRanking.jsx";
import Forecast from "./components/Forecast.jsx";

export default function App() {
  const [summary, setSummary] = useState(null);

  return (
    <div className="app">
      <header className="masthead">
        <div>
          <p className="kicker">Retail Analytics Ledger</p>
          <h1>Walmart Weekly Sales</h1>
        </div>
        <div className="status">
          <span className={`status-dot ${summary ? "live" : ""}`} />
          {summary
            ? `${summary.rows.toLocaleString()} rows · ${summary.stores.length} stores · ${summary.date_range.start} → ${summary.date_range.end}`
            : "Awaiting dataset"}
        </div>
      </header>

      <FileUpload onUploaded={setSummary} />

      {summary && (
        <>
          <UnemploymentCorrelation />
          <SeasonalTrend />
          <TemperatureCorrelation />
          <CpiCorrelation stores={summary.stores} />
          <StoreRanking />
          <Forecast stores={summary.stores} />
        </>
      )}

      <footer className="foot">FastAPI + React · Exponential Smoothing forecasts are estimates, not guarantees.</footer>
    </div>
  );
}
