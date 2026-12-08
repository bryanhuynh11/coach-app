"use client";
import { dailyXp } from "../lib/gamify.ts";
import type { AppState } from "../lib/storage.ts";

/** 12 weeks of training days; brighter means more XP that day. */
export default function Heatmap({ state }: { state: AppState }) {
  const today = new Date().toISOString().slice(0, 10);
  const days = dailyXp(state.history, today);
  const trained = days.filter((d) => d.xp > 0).length;
  return (
    <div className="card">
      <div className="row"><h2 className="grow" style={{ margin: 0 }}>Training days</h2><span className="muted">{trained} {trained === 1 ? "day" : "days"} in the last 12 weeks</span></div>
      <div className="heat" style={{ marginTop: 12 }}>
        {days.map((d) => (
          <i key={d.date} title={`${d.date}${d.xp ? `: ${d.xp} XP` : ""}`} className={d.date === today ? "t" : ""}
            style={d.xp ? { background: `rgba(244,181,44,${(0.3 + (Math.min(d.xp, 250) / 250) * 0.7).toFixed(2)})` } : undefined} />
        ))}
      </div>
    </div>
  );
}
