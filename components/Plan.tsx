"use client";
import { useState } from "react";
import type { AppState } from "../lib/storage.ts";
import { getApiKey } from "../lib/storage.ts";
import { WEEKDAYS, defaultProgram, parseProgram, programRequest, sortDays } from "../lib/program.ts";
import { askCoach, coachMode } from "../lib/coachClient.ts";

type Props = { state: AppState; setState: (f: (s: AppState) => AppState) => void; signedIn: boolean; onSignIn: () => void };

export default function Plan({ state, setState, signedIn, onSignIn }: Props) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const mode = coachMode(signedIn, getApiKey());
  const days = sortDays(state.trainingDays);
  const plan = state.plan;

  function toggleDay(d: string) {
    setState((s) => ({
      ...s,
      trainingDays: s.trainingDays.includes(d) ? s.trainingDays.filter((x) => x !== d) : [...s.trainingDays, d],
    }));
  }

  async function generate(useCoach: boolean) {
    if (!days.length) { setMsg("Pick at least one training day."); return; }
    setMsg("");
    let next = defaultProgram(state.levels, days);
    if (useCoach && mode !== "offline") {
      setBusy(true);
      try {
        const raw = await askCoach(mode, getApiKey(), state, [{ role: "user", content: programRequest(days) }], "program");
        const parsed = parseProgram(raw, state.levels, days);
        if (parsed) next = parsed;
        else setMsg("The coach's reply wasn't a usable plan, so this is the default plan.");
      } catch (e) {
        setMsg(`Coach unavailable (${e instanceof Error ? e.message : String(e)}). Showing the default plan.`);
      } finally { setBusy(false); }
    }
    setState((s) => ({ ...s, plan: next, planDone: {} }));
  }

  const total = plan ? plan.days.reduce((n, d) => n + d.items.length, 0) : 0;
  const done = plan ? Object.values(state.planDone).filter(Boolean).length : 0;

  return (
    <section>
      <div className="card">
        <h2>Your training week</h2>
        <div className="muted" style={{ marginBottom: 8 }}>Which days do you train?</div>
        <div className="row daychips">
          {WEEKDAYS.map((d) => (
            <button key={d} className={state.trainingDays.includes(d) ? "on" : ""} onClick={() => toggleDay(d)}>{d}</button>
          ))}
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="primary" disabled={busy || mode === "offline"} onClick={() => generate(true)}>
            {busy ? "Coach is planning…" : "Build my week with the coach"}
          </button>
          <button className="ghost" disabled={busy} onClick={() => generate(false)}>Quick default plan</button>
        </div>
        {mode === "offline" && <p className="muted" style={{ marginBottom: 0 }}><button className="link" onClick={onSignIn}>Sign in</button> to let the coach build your week.</p>}
        {msg && <p className="muted" style={{ color: "#f0883e", marginBottom: 0 }}>{msg}</p>}
      </div>

      {plan && (
        <>
          <p className="muted">
            {plan.source === "coach" ? "Built by your coach" : "Default plan"} · {done}/{total} done ·
            exercises and targets come from your current levels, so they update as you level up in Train.
          </p>
          {plan.days.map((d) => (
            <div className="card" key={d.day}>
              <div className="row"><h2 className="grow" style={{ margin: 0 }}>{d.day}</h2><span className="pill">{d.focus}</span></div>
              <div style={{ marginTop: 8 }}>
                {d.items.map((it, i) => {
                  const k = `${d.day}-${i}`;
                  return (
                    <label key={k} className={`check ${state.planDone[k] ? "done" : ""}`}>
                      <input type="checkbox" checked={!!state.planDone[k]}
                        onChange={(e) => setState((s) => ({ ...s, planDone: { ...s.planDone, [k]: e.target.checked } }))} />
                      <span>
                        <b>{it.exercise}</b> · {it.sets} × {it.target} {it.unit}
                        {it.ladderId && <span className="pill" style={{ marginLeft: 6 }}>{it.ladderId}</span>}
                        {it.notes && <span className="muted"> — {it.notes}</span>}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
          <button className="ghost" onClick={() => setState((s) => ({ ...s, planDone: {} }))}>Start a new week (clear checkmarks)</button>
        </>
      )}
    </section>
  );
}
