# Walmart Sales Analytics — FastAPI + React

This is your original Walmart weekly-sales notebook, rebuilt as a full-stack
app. Every analysis from the notebook is now a live endpoint with a matching
chart in the dashboard:

| # | Question | Endpoint |
|---|----------|----------|
| Q1 | Unemployment vs. weekly sales, per store | `GET /api/correlation/unemployment` |
| Q2 | Seasonal trend decomposition | `GET /api/seasonal-decompose` |
| Q3 | Temperature vs. weekly sales | `GET /api/correlation/temperature` |
| Q4 | CPI vs. weekly sales, per store | `GET /api/correlation/cpi` |
| Q5/Q6 | Top/worst performing stores | `GET /api/stores/ranking`, `/api/stores/best-worst` |
| Bonus | Exponential Smoothing forecast | `GET /api/forecast/{store_id}` |

The original notebook read the CSV from a hardcoded local path
(`D:/Study/...`). The app instead lets you **upload the CSV from the
browser** — the backend keeps it in memory for the session.

## Project structure

```
walmart-app/
├── backend/
│   ├── main.py          # FastAPI app — all analysis endpoints
│   └── requirements.txt
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── App.jsx
        ├── api.js
        ├── index.css
        └── components/
            ├── FileUpload.jsx
            ├── UnemploymentCorrelation.jsx
            ├── SeasonalTrend.jsx
            ├── TemperatureCorrelation.jsx
            ├── CpiCorrelation.jsx
            ├── StoreRanking.jsx
            └── Forecast.jsx
```

## Run the backend

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

The API will be live at `http://localhost:8000`. Interactive docs (Swagger)
are auto-generated at `http://localhost:8000/docs` — useful for testing
endpoints directly before wiring up the frontend.

## Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite is configured (see `vite.config.js`) to
proxy any `/api/*` request to the backend at `localhost:8000`, so you don't
need to deal with CORS during development — just make sure both servers are
running.

## Using it

1. Open the app and drop in your `Walmart DataSet.csv` (same schema as the
   original: `Store, Date, Weekly_Sales, Holiday_Flag, Temperature,
   Fuel_Price, CPI, Unemployment`).
2. Every section below the upload loads automatically once the file is
   parsed — unemployment correlation, seasonal decomposition, temperature
   correlation, CPI correlation (with a per-store drill-down), the
   top/worst store ranking, and a forecast panel where you can pick any
   store and forecast horizon (4–52 weeks).

## Notes on productionizing

- The dataset currently lives in a single in-memory variable on the
  backend (`STATE["df"]` in `main.py`) — fine for local use or a demo, but
  it means one dataset at a time and it's lost on server restart. For
  multi-user or persistent use, swap this for a database or per-session
  storage (e.g. keyed by an upload ID stored in a cookie).
- CORS is wide open (`allow_origins=["*"]`) for development — restrict this
  to your actual frontend origin before deploying.
- The Exponential Smoothing model needs at least 20 weekly data points for
  a given store to fit; stores with less history will return a 400 with an
  explanation.
