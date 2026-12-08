"use client";
import { useState } from "react";
import { advice, readiness, upsertCheckIn, type CheckIn as CI } from "../lib/checkin.ts";
import type { AppState } from "../lib/storage.ts";

type Props = { state: AppState; setState: (f: (s: AppState) => AppState) => void };
const FIELDS: [keyof Omit<CI, "date">, string, string][] = [["sleep", "Sleep", "1 bad · 5 great"], ["soreness", "Soreness", "1 fresh · 5 wrecked"], ["energy", "Energy", "1 drained · 5 fired up"]];

/** Daily recovery check-in with a readiness gauge. */
export default function CheckIn({ state, setState }: Props) {
  const today = new Date().toISOString().slice(0, 10);
  const saved = state.checkins.find((c) => c.date === today);
  const last = saved ?? state.checkins[state.checkins.length - 1];
  const [v, setV] = useState({ sleep: last?.sleep ?? 4, soreness: last?.soreness ?? 2, energy: last?.energy ?? 4 });
  const r = readiness({ date: today, ...v });
  const a = advice(r);
  const col = a.level === "full" ? "var(--ok)" : a.level === "normal" ? "var(--gold)" : "var(--accent)";
  const ang = Math.PI * (1 - r / 100), x = 100 + 80 * Math.cos(ang), y = 100 - 80 * Math.sin(ang);
  return (
    <div className="card checkin">
      <div className="row"><h2 className="grow" style={{ margin: 0 }}>Recovery check-in</h2><span className="pill">{saved ? "Saved today" : "Not done today"}</span></div>
      <div className="checkgrid">
        <svg viewBox="0 0 200 120" className="dial" role="img" aria-label={`Readiness ${r}%`}>
          <path d="M20 100a80 80 0 0 1 160 0" fill="none" stroke="var(--line)" strokeWidth="16" strokeLinecap="round" />
          {r > 0 && <path d={`M20 100A80 80 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`} fill="none" stroke={col} strokeWidth="16" strokeLinecap="round" />}
          <text x="100" y="92" textAnchor="middle" fontSize="38" fontWeight="700" fill="var(--text)">{r}%</text>
          <text x="100" y="114" textAnchor="middle" fontSize="13" fill="var(--muted)">readiness</text>
        </svg>
        <div>
          {FIELDS.map(([k, label, hint]) => (
            <label key={k} className="slider"><span>{label}<small className="muted"> {hint}</small></span>
              <input type="range" min={1} max={5} value={v[k]} onChange={(e) => setV({ ...v, [k]: Number(e.target.value) })} /><b>{v[k]}</b>
            </label>
          ))}
          <p className="advice" style={{ borderColor: col }}>{a.text}</p>
          <button className="primary" onClick={() => setState((s) => ({ ...s, checkins: upsertCheckIn(s.checkins ?? [], { date: today, ...v }) }))}>
            {saved ? "Update check-in" : "Save check-in"}
          </button>
        </div>
      </div>
    </div>
  );
}
