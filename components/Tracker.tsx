"use client";
import { useState } from "react";
import { LADDERS, nextLevel, passesLevel, type SessionLog } from "../lib/progressions.ts";
import type { AppState } from "../lib/storage.ts";
import CheckIn from "./CheckIn";
import Heatmap from "./Heatmap";
import LevelUp, { type LevelUpInfo } from "./LevelUp";

type Props = { state: AppState; setState: (f: (s: AppState) => AppState) => void };

export default function Tracker({ state, setState }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const [inputs, setInputs] = useState<string[]>([]);
  const [toast, setToast] = useState("");
  const [up, setUp] = useState<LevelUpInfo | null>(null);

  function log(ladderId: string) {
    const ladder = LADDERS.find((l) => l.id === ladderId)!;
    const cur = state.levels[ladderId] ?? 0;
    const lv = ladder.levels[cur];
    const results = inputs.slice(0, lv.sets).map((v) => Number(v) || 0);
    const entry: SessionLog = { date: new Date().toISOString(), ladderId, level: cur, results };
    const nl = nextLevel(ladder, cur, [...state.history, entry]);
    if (nl > cur) {
      setToast(`Level up! ${ladder.title}: ${ladder.levels[nl].name} unlocked.`);
      setUp({ ladder: ladder.title, from: lv, to: ladder.levels[nl], last: nl === ladder.levels.length - 1 });
    } else setToast(passesLevel(lv, results) ? "Target hit. One more like that to level up." : "Logged. Keep building.");
    setState((s) => ({ ...s, history: [...s.history, entry], levels: { ...s.levels, [ladderId]: nl } }));
    setOpen(null);
    setInputs([]);
  }

  return (
    <section>
      {up && <LevelUp info={up} onClose={() => setUp(null)} />}
      <CheckIn state={state} setState={setState} />
      {toast && <p className="toast">{toast}</p>}
      {LADDERS.map((ladder) => {
        const cur = state.levels[ladder.id] ?? 0;
        const lv = ladder.levels[cur];
        const passes = state.history.filter((h) => h.ladderId === ladder.id && h.level === cur && passesLevel(lv, h.results)).length;
        return (
          <div className="card" key={ladder.id}>
            <div className="row">
              <div className="grow">
                <span className="pill">{ladder.title} · level {cur + 1}/{ladder.levels.length}</span>
                <h2 style={{ margin: "6px 0 2px" }}>{lv.name}</h2>
                <div className="muted">{lv.sets} × {lv.target} {lv.unit} · {lv.cue}</div>
                <div className="muted">Passing sessions at this level: {Math.min(passes, 2)}/2</div>
              </div>
              <button className="ghost" onClick={() => { setOpen(open === ladder.id ? null : ladder.id); setInputs(Array(lv.sets).fill("")); setToast(""); }}>
                {open === ladder.id ? "Cancel" : "Log session"}
              </button>
            </div>
            <div className="bar"><div style={{ width: `${((cur + Math.min(passes, 2) / 2) / ladder.levels.length) * 100}%` }} /></div>
            {open === ladder.id && (
              <div className="row" style={{ marginTop: 12 }}>
                {Array.from({ length: lv.sets }).map((_, i) => (
                  <label key={i} className="muted">Set {i + 1}{" "}
                    <input type="number" min={0} value={inputs[i] ?? ""} onChange={(e) => { const n = [...inputs]; n[i] = e.target.value; setInputs(n); }} />
                  </label>
                ))}
                <button className="ghost" onClick={() => setInputs(Array(lv.sets).fill(String(lv.target)))}>On target</button>
                <button className="primary" onClick={() => log(ladder.id)}>Save</button>
              </div>
            )}
          </div>
        );
      })}
      <Heatmap state={state} />
      {state.history.length > 0 && (
        <div className="card">
          <h2>Recent sessions</h2>
          <table><tbody>
            {state.history.slice(-10).reverse().map((h, i) => {
              const l = LADDERS.find((x) => x.id === h.ladderId);
              return <tr key={i}><td className="muted">{h.date.slice(0, 10)}</td><td>{l?.levels[h.level]?.name}</td><td>{h.results.join(" / ")}</td></tr>;
            })}
          </tbody></table>
        </div>
      )}
    </section>
  );
}
