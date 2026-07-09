import axios from "axios";

const client = axios.create({ baseURL: "/api" });

export const api = {
  health: () => client.get("/health").then((r) => r.data),

  upload: (file) => {
    const form = new FormData();
    form.append("file", file);
    return client
      .post("/upload", form, { headers: { "Content-Type": "multipart/form-data" } })
      .then((r) => r.data);
  },

  unemploymentCorrelation: () => client.get("/correlation/unemployment").then((r) => r.data),
  temperatureCorrelation: () => client.get("/correlation/temperature").then((r) => r.data),
  cpiCorrelation: () => client.get("/correlation/cpi").then((r) => r.data),
  cpiSeries: (store) => client.get(`/correlation/cpi/${store}/series`).then((r) => r.data),
  seasonalDecompose: () => client.get("/seasonal-decompose").then((r) => r.data),
  storeRanking: () => client.get("/stores/ranking").then((r) => r.data),
  bestWorst: () => client.get("/stores/best-worst").then((r) => r.data),
  forecast: (store, periods = 12) =>
    client.get(`/forecast/${store}`, { params: { periods } }).then((r) => r.data),
};

export function errorMessage(err) {
  return err?.response?.data?.detail || err?.message || "Something went wrong";
}
