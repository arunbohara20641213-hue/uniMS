"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BrowserQRCodeReader } from "@zxing/browser";

interface CheckinResponse {
  error?: string;
  courseTitle?: string;
  checkedInAt?: string;
}

export default function AttendanceScanPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);
  const [token, setToken] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => () => controlsRef.current?.stop(), []);

  async function startScanner() {
    setError("");
    controlsRef.current?.stop();
    if (!videoRef.current) {
      setError("Camera preview is unavailable. Try entering the QR token manually.");
      return;
    }

    try {
      const reader = new BrowserQRCodeReader();
      const controls = await reader.decodeFromVideoDevice(undefined, videoRef.current, (result, _decodeError, scanner) => {
        if (!result) return;
        scanner.stop();
        controlsRef.current = null;
        setToken(result.getText());
      });
      controlsRef.current = controls;
    } catch {
      setError("Camera access failed. Allow camera permission or enter the token manually.");
    }
  }

  async function submitCheckin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    controlsRef.current?.stop();
    controlsRef.current = null;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/attendance/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const result = await response.json() as CheckinResponse;
      if (!response.ok) {
        setError(result.error ?? "Check-in failed.");
        return;
      }
      setMessage(`Checked in to ${result.courseTitle ?? "the course"} successfully.`);
      setToken("");
    } catch {
      setError("Unable to reach the attendance service. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="breadcrumb"><Link href="/attendance" className="link">Attendance</Link> / QR check-in</div>
      <div className="page-head">
        <div>
          <span className="eyebrow">Student Records</span>
          <h1>Scan attendance QR</h1>
        </div>
        <Link href="/attendance/history" className="btn btn-ghost">Attendance history</Link>
      </div>
      <div className="detail-grid">
        <section className="panel panel-slim">
          <h2>Use your camera</h2>
          <p style={{ marginBottom: 16, opacity: 0.7, fontSize: 13 }}>
            Scan the QR code displayed by your faculty member. The code is valid only for its active attendance session.
          </p>
          <video
            ref={videoRef}
            aria-label="Camera QR scanner"
            style={{ width: "100%", maxHeight: 320, background: "#111", objectFit: "cover", marginBottom: 12 }}
          />
          <button type="button" className="btn btn-primary" onClick={startScanner}>Start camera scanner</button>
        </section>
        <section className="panel panel-slim">
          <h2>Submit check-in</h2>
          <form onSubmit={submitCheckin}>
            <label htmlFor="qr-token">QR token</label>
            <input
              id="qr-token"
              className="input"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="Scan a code or paste its token"
              autoComplete="off"
              required
            />
            <button type="submit" className="btn btn-success" disabled={busy || !token} style={{ marginTop: 14 }}>
              {busy ? "Checking in..." : "Check in"}
            </button>
          </form>
          {error && <p role="alert" style={{ color: "var(--crimson)", marginTop: 16 }}>{error}</p>}
          {message && <p role="status" style={{ color: "var(--evergreen)", marginTop: 16 }}>{message}</p>}
        </section>
      </div>
    </div>
  );
}
