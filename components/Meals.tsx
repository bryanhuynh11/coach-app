"use client";
import { useState } from "react";
import { targetsFor, mealSplit, PREP_STEPS, type Goal } from "../lib/nutrition.ts";
import { sevenDayAverage, suggestAdjustment, twoWeekChange, upsertEntry, addDays } from "../lib/weight.ts";
import { today } from "../lib/coachPrompt.ts";
import type { AppState } from "../lib/storage.ts";

type Props = { state: AppState; setState: (f: (s: AppState) => AppState) => void };

function Sparkline({ state, date }: { state: AppState; date: string }) {
  const start = addDays(date, -27);
  const pts = state.weights.filter((w) => w.date >= start && w.date <= date);
  if (pts.length < 2) return null;
  const days = (d: string) => (Date.parse(d) - Date.parse(start)) / 86_400_000;
  const avgs = pts.map((p) => ({ x: days(p.date), y: sevenDayAverage(state.weights, p.date)! }));
  const ys = pts.map((p) => p.lb).concat(avgs.map((a) => a.y));
  const lo = Math.min(...ys) - 0.5, hi = Math.max(...ys) + 0.5;
  const W = 560, H = 120;
  const X = (x: number) => (x / 27) * (W - 20) + 10;
  const Y = (y: number) => H - 10 - ((y - lo) / (hi - lo)) * (H - 20);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: 120, marginTop: 8 }} aria-label="Bodyweight, last 4 weeks">
      {pts.map((p) => <circle key={p.date} cx={X(days(p.date))} cy={Y(p.lb)} r={3} fill="var(--muted)" />)}
      <polyline fill="none" stroke="var(--accent)" strokeWidth={2.5} points={avgs.map((a) => `${X(a.x)},${Y(a.y)}`).join(" ")} />
      <text x={10} y={12} fill="var(--muted)" fontSize={11}>{hi.toFixed(1)}</text>
      <text x={10} y={H - 2} fill="var(--muted)" fontSize={11}>{lo.toFixed(1)}</text>
    </svg>
  );
}

export default function Meals({ state, setState }: Props) {
  const date = today();
  const [entry, setEntry] = useState("");
  const goal = (state.goal as Goal) ?? "maintain";
  const avg = sevenDayAverage(state.weights, date);
  const weight = avg ?? state.weightLb ?? 170;
  const t = targetsFor(weight, goal, state.calorieAdjust);
  const change = twoWeekChange(state.weights, date);
  const suggestion = suggestAdjustment(state.weights, goal, date, state.calorieAdjust, state.lastAdjustDate);
  const todays = state.weights.find((w) => w.date === date);

  function logWeight() {
    const lb = Number(entry);
    if (!lb || lb < 60 || lb > 500) return;
    setState((s) => ({ ...s, weights: upsertEntry(s.weights, { date, lb: Math.round(lb * 10) / 10 }) }));
    setEntry("");
  }

  return (
    <section>
      <div className="card row">
        <label>Name <input value={state.name ?? ""} onChange={(e) => setState((s) => ({ ...s, name: e.target.value }))} placeholder="Your name" /></label>
        <label>Starting weight (lb) <input type="number" placeholder="170" value={state.weightLb ?? ""} onChange={(e) => { const v = e.target.value; setState((s) => ({ ...s, weightLb: v === "" ? undefined : Number(v) || undefined })); }} /></label>
        <label>Goal{" "}
          <select value={goal} onChange={(e) => setState((s) => ({ ...s, goal: e.target.value }))}>
            <option value="cut">Cut (lose fat)</option>
            <option value="maintain">Maintain</option>
            <option value="build">Build (gain muscle)</option>
          </select>
        </label>
      </div>

      <div className="card">
        <h2>Bodyweight</h2>
        <div className="row">
          <input type="number" step="0.1" placeholder={todays ? String(todays.lb) : "lb"} value={entry}
            onChange={(e) => setEntry(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") logWeight(); }} />
          <button className="primary" onClick={logWeight} disabled={!entry}>{todays ? "Update today" : "Log today"}</button>
          <span className="muted grow">Weigh in the morning, same conditions. Daily numbers bounce; the 7-day average is what counts.</span>
        </div>
        <div className="row" style={{ gap: 24, marginTop: 12 }}>
          <div><b>{avg ?? "—"}</b> <span className="muted">lb 7-day avg</span></div>
          <div><b>{change === null ? "—" : `${change > 0 ? "+" : ""}${change}`}</b> <span className="muted">lb vs 2 weeks ago</span></div>
          <div><b>{state.weights.length}</b> <span className="muted">weigh-ins</span></div>
        </div>
        <Sparkline state={state} date={date} />
        {change === null && (
          <p className="muted" style={{ marginBottom: 0 }}>Log at least 3 weigh-ins a week. After about 3 weeks the app can compare averages and adjust your calories.</p>
        )}
      </div>

      {suggestion && (
        <div className="card suggest">
          <b>Calorie adjustment suggested: {suggestion.delta > 0 ? "+" : ""}{suggestion.delta} kcal</b>
          <p style={{ margin: "6px 0 10px" }}>{suggestion.reason}</p>
          <button className="primary" onClick={() => setState((s) => ({ ...s, calorieAdjust: s.calorieAdjust + suggestion.delta, lastAdjustDate: date }))}>Apply</button>
        </div>
      )}

      <div className="card">
        <h2>Daily targets</h2>
        <div className="row" style={{ gap: 24 }}>
          <div><b>{t.calories}</b> <span className="muted">kcal</span></div>
          <div><b>{t.proteinG}g</b> <span className="muted">protein</span></div>
          <div><b>{t.carbsG}g</b> <span className="muted">carbs</span></div>
          <div><b>{t.fatG}g</b> <span className="muted">fat</span></div>
        </div>
        <p className="muted">
          Based on {avg ? `your 7-day average (${avg} lb)` : state.weightLb ? `your starting weight (${weight} lb)` : `170 lb until you enter your weight`}
          {state.calorieAdjust ? `, including a ${state.calorieAdjust > 0 ? "+" : ""}${state.calorieAdjust} kcal adjustment from your trend` : ""}.
          Rough estimates; the app changes them at most every 2 weeks, by 200 kcal, within ±600.
          {state.calorieAdjust !== 0 && <> <button className="ghost" style={{ padding: "0 6px" }} onClick={() => setState((s) => ({ ...s, calorieAdjust: 0, lastAdjustDate: undefined }))}>Reset adjustment</button></>}
        </p>
      </div>
      <div className="card">
        <h2>Meal plan</h2>
        <table><tbody>
          {mealSplit(t).map((m) => (
            <tr key={m.name}><td><b>{m.name}</b></td><td className="muted">{m.idea}</td><td>{m.calories} kcal</td><td>{m.proteinG}g P</td></tr>
          ))}
        </tbody></table>
      </div>
      <div className="card">
        <h2>Meal prep</h2>
        <ol>{PREP_STEPS.map((p) => <li key={p}>{p}</li>)}</ol>
      </div>
    </section>
  );
}
