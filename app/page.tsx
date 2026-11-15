"use client";
import { useEffect, useState } from "react";
import { load, save, EMPTY, type AppState } from "../lib/storage.ts";
import Tracker from "../components/Tracker";
import Meals from "../components/Meals";
import Coach from "../components/Coach";

const TABS = ["Train", "Meals", "Coach"] as const;

export default function Home() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Train");
  const [state, setState] = useState<AppState>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => { setState(load()); setReady(true); }, []);
  useEffect(() => { if (ready) save(state); }, [state, ready]);

  return (
    <main>
      <h1>Coach</h1>
      <p className="sub">Calisthenics &amp; MMA progression, meal plans, and an AI coach that learns you.</p>
      <div className="tabs">
        {TABS.map((t) => (
          <button key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>
      {!ready ? <p className="muted">Loading…</p> : (
        <>
          {tab === "Train" && <Tracker state={state} setState={setState} />}
          {tab === "Meals" && <Meals state={state} setState={setState} />}
          {tab === "Coach" && <Coach state={state} setState={setState} />}
        </>
      )}
      <p className="muted" style={{ marginTop: 32 }}>
        v0 · your data stays in this browser · general fitness guidance, not medical advice ·{" "}
        <a href="https://github.com/bryanhuynh11/coach-app" style={{ color: "inherit" }}>source</a>
      </p>
    </main>
  );
}
