import { useRef, useState } from "react";
import { api, errorMessage } from "../api.js";

export default function FileUpload({ onUploaded }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fileName, setFileName] = useState(null);

  async function handleFile(file) {
    if (!file) return;
    setFileName(file.name);
    setBusy(true);
    setError(null);
    try {
      const summary = await api.upload(file);
      onUploaded(summary);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <p className="eyebrow">Step 1</p>
      <h2>Load the dataset</h2>
      <p className="answer">
        Upload the Walmart weekly sales CSV. Expected columns: Store, Date,
        Weekly_Sales, Temperature, CPI, Unemployment (Fuel_Price and
        Holiday_Flag are optional).
      </p>

      {error && <div className="error-banner">{error}</div>}

      <div
        className={`upload-zone ${dragOver ? "dragover" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        {busy ? (
          <div className="loading-line">Reading {fileName}…</div>
        ) : (
          <>
            <div>Drop the CSV here, or click to browse</div>
            <div className="hint">{fileName || "Walmart DataSet.csv"}</div>
          </>
        )}
      </div>
    </section>
  );
}
