"use client";
import { targetsFor, mealSplit, PREP_STEPS, type Goal } from "../lib/nutrition.ts";
import type { AppState } from "../lib/storage.ts";

type Props = { state: AppState; setState: (f: (s: AppState) => AppState) => void };

export default function Meals({ state, setState }: Props) {
  const weight = state.weightLb ?? 170;
  const goal = (state.goal as Goal) ?? "maintain";
  const t = targetsFor(weight, goal);
  return (
    <section>
      <div className="card row">
        <label>Name <input value={state.name ?? ""} onChange={(e) => setState((s) => ({ ...s, name: e.target.value }))} placeholder="Your name" /></label>
        <label>Bodyweight (lb) <input type="number" value={weight} onChange={(e) => setState((s) => ({ ...s, weightLb: Number(e.target.value) || undefined }))} /></label>
        <label>Goal{" "}
          <select value={goal} onChange={(e) => setState((s) => ({ ...s, goal: e.target.value }))}>
            <option value="cut">Cut (lose fat)</option>
            <option value="maintain">Maintain</option>
            <option value="build">Build (gain muscle)</option>
          </select>
        </label>
      </div>
      <div className="card">
        <h2>Daily targets</h2>
        <div className="row" style={{ gap: 24 }}>
          <div><b>{t.calories}</b> <span className="muted">kcal</span></div>
          <div><b>{t.proteinG}g</b> <span className="muted">protein</span></div>
          <div><b>{t.carbsG}g</b> <span className="muted">carbs</span></div>
          <div><b>{t.fatG}g</b> <span className="muted">fat</span></div>
        </div>
        <p className="muted">Rough starting estimates. Adjust by ~200 kcal if your weight doesn&apos;t move the way you want after 2 weeks.</p>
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
