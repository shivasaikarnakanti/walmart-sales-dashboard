"""
Walmart Weekly Sales Analytics API
-----------------------------------
Reproduces the analysis from the original notebook as REST endpoints:

  Q1. Does unemployment affect weekly sales, and which stores suffer most?
  Q2. Seasonal trend decomposition of weekly sales.
  Q3. Does temperature affect weekly sales?
  Q4. Does CPI affect weekly sales, per store?
  Q5. Top performing stores.
  Q6. Worst performing store & spread between best/worst.
  Bonus: Exponential Smoothing forecast per store.

Data is uploaded via CSV (same schema as the original
"Walmart DataSet.csv": Store, Date, Weekly_Sales, Holiday_Flag,
Temperature, Fuel_Price, CPI, Unemployment) and kept in memory
for the lifetime of the server process.
"""

from datetime import timedelta
from io import BytesIO
from typing import Optional

import numpy as np
import pandas as pd
from fastapi import FastAPI, UploadFile, File, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from statsmodels.tsa.holtwinters import ExponentialSmoothing
from statsmodels.tsa.seasonal import seasonal_decompose

app = FastAPI(title="Walmart Sales Analytics API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten this to your frontend origin in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

REQUIRED_COLUMNS = {
    "Store",
    "Date",
    "Weekly_Sales",
    "Temperature",
    "CPI",
    "Unemployment",
}

# In-memory store for the uploaded dataset.
STATE = {"df": None}


def get_df() -> pd.DataFrame:
    if STATE["df"] is None:
        raise HTTPException(
            status_code=400,
            detail="No dataset uploaded yet. POST a CSV to /api/upload first.",
        )
    return STATE["df"]


def clean_nan(obj):
    """Recursively replace NaN/inf with None so FastAPI can JSON-encode it."""
    if isinstance(obj, dict):
        return {k: clean_nan(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [clean_nan(v) for v in obj]
    if isinstance(obj, float) and (np.isnan(obj) or np.isinf(obj)):
        return None
    return obj


@app.get("/api/health")
def health():
    return {"status": "ok", "data_loaded": STATE["df"] is not None}


@app.post("/api/upload")
async def upload_csv(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a .csv file")

    raw = await file.read()
    try:
        df = pd.read_csv(BytesIO(raw))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not parse CSV: {exc}")

    missing = REQUIRED_COLUMNS - set(df.columns)
    if missing:
        raise HTTPException(
            status_code=400,
            detail=f"CSV is missing required columns: {sorted(missing)}",
        )

    df["Date"] = pd.to_datetime(df["Date"], dayfirst=True, errors="coerce")
    df = df.dropna(subset=["Date"])
    df = df.sort_values("Date")

    STATE["df"] = df

    return clean_nan(
        {
            "rows": int(len(df)),
            "columns": list(df.columns),
            "stores": sorted(int(s) for s in df["Store"].unique()),
            "date_range": {
                "start": df["Date"].min().strftime("%Y-%m-%d"),
                "end": df["Date"].max().strftime("%Y-%m-%d"),
            },
            "duplicate_rows": int(df.duplicated().sum()),
            "null_counts": df.isnull().sum().to_dict(),
        }
    )


# ---------------------------------------------------------------------------
# Q1. Unemployment correlation
# ---------------------------------------------------------------------------
@app.get("/api/correlation/unemployment")
def unemployment_correlation():
    df = get_df()
    rows = []
    for store, g in df.groupby("Store"):
        corr = g["Weekly_Sales"].corr(g["Unemployment"])
        rows.append({"store": int(store), "correlation": corr})

    rows.sort(key=lambda r: (r["correlation"] is None, r["correlation"]))
    most_affected = [r for r in rows if r["correlation"] is not None and r["correlation"] < 0]

    return clean_nan(
        {
            "stores": rows,
            "most_affected_stores": most_affected,
            "worst_store": most_affected[0] if most_affected else None,
        }
    )


# ---------------------------------------------------------------------------
# Q2. Seasonal decomposition
# ---------------------------------------------------------------------------
@app.get("/api/seasonal-decompose")
def seasonal_decompose_endpoint(model: str = Query("additive", regex="^(additive|multiplicative)$")):
    df = get_df()
    weekly = df.set_index("Date").resample("W")["Weekly_Sales"].sum()

    if len(weekly) < 4:
        raise HTTPException(status_code=400, detail="Not enough data points to decompose")

    result = seasonal_decompose(weekly, model=model, period=52 if len(weekly) >= 104 else max(2, len(weekly) // 2))

    def series_to_points(s: pd.Series):
        return [
            {"date": idx.strftime("%Y-%m-%d"), "value": (None if pd.isna(v) else float(v))}
            for idx, v in s.items()
        ]

    return clean_nan(
        {
            "observed": series_to_points(weekly),
            "trend": series_to_points(result.trend),
            "seasonal": series_to_points(result.seasonal),
            "residual": series_to_points(result.resid),
        }
    )


# ---------------------------------------------------------------------------
# Q3. Temperature correlation
# ---------------------------------------------------------------------------
@app.get("/api/correlation/temperature")
def temperature_correlation():
    df = get_df()
    correlation = df["Weekly_Sales"].corr(df["Temperature"])

    sample = df.sample(min(500, len(df)), random_state=42)
    points = [
        {"temperature": float(t), "weekly_sales": float(s)}
        for t, s in zip(sample["Temperature"], sample["Weekly_Sales"])
    ]

    return clean_nan({"correlation": correlation, "sample_points": points})


# ---------------------------------------------------------------------------
# Q4. CPI correlation
# ---------------------------------------------------------------------------
@app.get("/api/correlation/cpi")
def cpi_correlation():
    df = get_df()
    rows = []
    for store, g in df.groupby("Store"):
        corr = g["Weekly_Sales"].corr(g["CPI"])
        rows.append({"store": int(store), "correlation": corr})
    rows.sort(key=lambda r: (r["correlation"] is None, r["correlation"]))
    return clean_nan({"stores": rows})


@app.get("/api/correlation/cpi/{store_id}/series")
def cpi_series_for_store(store_id: int):
    df = get_df()
    g = df[df["Store"] == store_id].sort_values("Date")
    if g.empty:
        raise HTTPException(status_code=404, detail=f"Store {store_id} not found")

    points = [
        {
            "date": row["Date"].strftime("%Y-%m-%d"),
            "cpi": float(row["CPI"]),
            "weekly_sales": float(row["Weekly_Sales"]),
        }
        for _, row in g.iterrows()
    ]
    return clean_nan({"store": store_id, "series": points})


# ---------------------------------------------------------------------------
# Q5 & Q6. Store rankings
# ---------------------------------------------------------------------------
@app.get("/api/stores/ranking")
def store_ranking():
    df = get_df()
    totals = df.groupby("Store")["Weekly_Sales"].sum().sort_values(ascending=False)
    rows = [{"store": int(s), "total_sales": float(v)} for s, v in totals.items()]
    return clean_nan({"stores": rows})


@app.get("/api/stores/best-worst")
def best_worst_store():
    df = get_df()
    totals = df.groupby("Store")["Weekly_Sales"].sum().sort_values()
    worst_store, worst_sales = totals.index[0], totals.iloc[0]
    best_store, best_sales = totals.index[-1], totals.iloc[-1]

    return clean_nan(
        {
            "best": {"store": int(best_store), "total_sales": float(best_sales)},
            "worst": {"store": int(worst_store), "total_sales": float(worst_sales)},
            "difference": float(best_sales - worst_sales),
        }
    )


# ---------------------------------------------------------------------------
# Bonus. Forecast per store (Exponential Smoothing)
# ---------------------------------------------------------------------------
@app.get("/api/forecast/{store_id}")
def forecast_store(store_id: int, periods: int = Query(12, ge=1, le=52)):
    df = get_df()
    store_data = df[df["Store"] == store_id].sort_values("Date")
    if store_data.empty:
        raise HTTPException(status_code=404, detail=f"Store {store_id} not found")

    weekly = store_data.set_index("Date").resample("W")["Weekly_Sales"].sum()

    if len(weekly) < 20:
        raise HTTPException(
            status_code=400,
            detail=f"Not enough data to forecast for store {store_id} (need at least 20 weekly points, have {len(weekly)})",
        )

    model = ExponentialSmoothing(weekly, trend="add", seasonal=None).fit()
    forecast = model.forecast(steps=periods)
    forecast_index = pd.date_range(start=weekly.index[-1] + timedelta(weeks=1), periods=periods, freq="W")

    history = [{"date": idx.strftime("%Y-%m-%d"), "value": float(v)} for idx, v in weekly.items()]
    forecast_points = [
        {"date": idx.strftime("%Y-%m-%d"), "value": float(v)}
        for idx, v in zip(forecast_index, forecast)
    ]

    return clean_nan({"store": store_id, "history": history, "forecast": forecast_points})


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
