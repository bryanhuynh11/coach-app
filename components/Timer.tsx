"use client";
import { useEffect, useRef, useState } from "react";
import { COMBO_LEVELS, comboEvery, makeCombo, spoken } from "../lib/combos.ts";
import { PRESETS, cueFor, formatClock, timerAt, totalDuration, type TimerConfig, type TimerState } from "../lib/timer.ts";

type Cue = "start" | "rest" | "done" | "warn";

function play(ctx: AudioContext, cue: Cue) {
  const pattern: Record<Cue, { f: number; n: number; gap: number; len: number }> = {
    start: { f: 880, n: 1, gap: 0, len: 1.4 },
    rest: { f: 660, n: 2, gap: 0.35, len: 0.8 },
    done: { f: 880, n: 3, gap: 0.35, len: 0.9 },
    warn: { f: 1320, n: 3, gap: 0.15, len: 0.08 },
  };
  const p = pattern[cue];
  for (let i = 0; i < p.n; i++) {
    const t = ctx.currentTime + i * p.gap;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = cue === "warn" ? "square" : "sine";
    osc.frequency.value = p.f;
    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + p.len);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + p.len);
  }
}

export default function Timer() {
  const [cfg, setCfg] = useState<TimerConfig>(PRESETS[0].config);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const startedAt = useRef(0);
  const base = useRef(0);
  const prev = useRef<TimerState | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const wake = useRef<{ release: () => Promise<void> } | null>(null);

  const st = timerAt(cfg, elapsed);
  const [comboOn, setComboOn] = useState(true);
  const [comboLvl, setComboLvl] = useState(0);
  const [voice, setVoice] = useState(true);
  const [combo, setCombo] = useState<string[]>([]);
  const lastCall = useRef(-99);

  function callCombo() {
    const c = makeCombo(comboLvl);
    setCombo(c);
    if (!voice || typeof speechSynthesis === "undefined") return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(spoken(c)); u.rate = 1.15; speechSynthesis.speak(u); } catch { /* no speech; text still shows */ }
  }

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setElapsed(base.current + (performance.now() - startedAt.current) / 1000), 200);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    const cue = cueFor(cfg, prev.current, st);
    if (cue && audio.current) play(audio.current, cue);
    prev.current = st;
    if (st.phase === "done") stop();
    // Combo calls: a new one every few seconds during rounds, never in the last 3 seconds.
    if (comboOn && st.phase === "round" && st.remaining > 3 && elapsed - lastCall.current >= comboEvery(comboLvl)) {
      lastCall.current = elapsed;
      callCombo();
    }
    if (st.phase !== "round" && combo.length) setCombo([]);
  }); // runs each tick

  async function start() {
    if (!audio.current) audio.current = new AudioContext();
    await audio.current.resume();
    if (st.phase === "done") { setElapsed(0); base.current = 0; prev.current = null; }
    else base.current = elapsed;
    startedAt.current = performance.now();
    setRunning(true);
    try {
      const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
      wake.current = (await nav.wakeLock?.request("screen")) ?? null;
    } catch { /* not supported; fine */ }
  }
  function stop() {
    setRunning(false);
    wake.current?.release().catch(() => {});
    wake.current = null;
  }
  function reset() { stop(); setElapsed(0); base.current = 0; prev.current = null; lastCall.current = -99; setCombo([]); }

  // Inputs keep what you type (even empty) and only update the timer when it's a valid number.
  const [draft, setDraft] = useState<Partial<Record<keyof TimerConfig, string>>>({});
  const minFor = (k: keyof TimerConfig) => (k === "restSec" || k === "warnSec" ? 0 : 1);
  const field = (k: keyof TimerConfig) => ({
    type: "number",
    min: minFor(k),
    value: draft[k] ?? String(cfg[k]),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = e.target.value;
      setDraft((d) => ({ ...d, [k]: v }));
      const n = Math.round(Number(v));
      if (v !== "" && Number.isFinite(n) && n >= minFor(k)) { reset(); setCfg((c) => ({ ...c, [k]: n })); }
    },
    onBlur: () => setDraft((d) => ({ ...d, [k]: undefined })),
  });
  const label = st.phase === "done" ? "Done" : st.phase === "rest" ? `Rest · next is round ${st.round + 1}` : `Round ${st.round} of ${cfg.rounds}`;
  const warn = st.phase === "round" && st.remaining <= cfg.warnSec && running;

  return (
    <section>
      <div className={`card timer phase-${st.phase} ${warn ? "warn" : ""}`}>
        <div className="phase">{label}</div>
        <div className="clock">{formatClock(st.phase === "done" ? 0 : st.remaining)}</div>
        {comboOn && (
          <div className="combo" aria-live="polite">
            <div className="combocall">{combo.length ? combo.join("  ›  ") : running ? "" : "Combos will be called here"}</div>
            <div className="muted">{combo.length ? spoken(combo) : ""}</div>
          </div>
        )}
        <div className="row" style={{ justifyContent: "center" }}>
          {running
            ? <button className="primary big" onClick={() => { base.current = elapsed; stop(); }}>Pause</button>
            : <button className="primary big" onClick={start}>{elapsed > 0 && st.phase !== "done" ? "Resume" : "Start"}</button>}
          <button className="ghost" onClick={reset}>Reset</button>
        </div>
        <div className="muted" style={{ textAlign: "center", marginTop: 8 }}>
          Total {formatClock(totalDuration(cfg))} · bell at each round, {cfg.warnSec}s warning beeps
        </div>
      </div>
      <div className="card">
        <h2>Combo caller</h2>
        <div className="row">
          <label className="muted row"><input type="checkbox" checked={comboOn} onChange={(e) => setComboOn(e.target.checked)} /> Call combos</label>
          <label className="muted row"><input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} /> Say them out loud</label>
        </div>
        <div className="daychips row" style={{ marginTop: 10 }}>
          {COMBO_LEVELS.map((l, i) => <button key={l} className={i === comboLvl ? "on" : ""} onClick={() => setComboLvl(i)}>{l}</button>)}
        </div>
        <p className="muted" style={{ marginTop: 8 }}>1 jab · 2 cross · 3 lead hook · 4 rear hook · 5 lead uppercut · 6 rear uppercut. Intermediate adds slips, rolls and lead kicks; Advanced adds rear kicks, teeps, sprawls and level changes. A new combo every {comboEvery(comboLvl)} seconds.</p>
      </div>
      <div className="card">
        <h2>Rounds</h2>
        <div className="row">
          <select value={PRESETS.findIndex((p) => JSON.stringify(p.config) === JSON.stringify(cfg))}
            onChange={(e) => { reset(); setDraft({}); const p = PRESETS[Number(e.target.value)]; if (p) setCfg(p.config); }}>
            <option value={-1}>Custom</option>
            {PRESETS.map((p, i) => <option key={p.name} value={i}>{p.name}</option>)}
          </select>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <label className="muted">Rounds <input {...field("rounds")} /></label>
          <label className="muted">Round (sec) <input {...field("roundSec")} /></label>
          <label className="muted">Rest (sec) <input {...field("restSec")} /></label>
          <label className="muted">Warning (sec) <input {...field("warnSec")} /></label>
        </div>
      </div>
    </section>
  );
}
