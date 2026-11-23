"use client";
// Shown instead of Next's blank "Application error" page. The usual cause is a page cached
// from an older deploy asking for code files that changed, so reload once automatically.
import { useEffect } from "react";

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error);
    try {
      const last = Number(sessionStorage.getItem("coach-reload") || 0);
      if (Date.now() - last > 15000) {
        sessionStorage.setItem("coach-reload", String(Date.now()));
        window.location.reload();
      }
    } catch {
      /* sessionStorage blocked: leave the button */
    }
  }, [error]);

  return (
    <html lang="en">
      <body style={{ background: "#0e0f11", color: "#eceef0", font: "16px/1.5 system-ui, sans-serif", padding: 24 }}>
        <h2 style={{ marginTop: 0 }}>Coach needs a refresh</h2>
        <p style={{ color: "#9aa0a8" }}>The app was probably just updated. Your data is safe in this browser.</p>
        <button
          onClick={() => window.location.reload()}
          style={{ background: "#e4572e", color: "white", border: 0, borderRadius: 6, padding: "10px 18px", font: "inherit", fontWeight: 600 }}
        >
          Reload
        </button>
        <p style={{ color: "#6b7078", fontSize: 12, marginTop: 24 }}>Details: {error?.message || "unknown error"}</p>
      </body>
    </html>
  );
}
