"use client";
import { useState } from "react";
import type { AppState } from "../lib/storage.ts";
import { getApiKey, setApiKey } from "../lib/storage.ts";
import { askCoach, coachMode } from "../lib/coachClient.ts";
import { extractNote } from "../lib/coachPrompt.ts";
import { fallbackReply } from "../lib/fallbackCoach.ts";

type Props = { state: AppState; setState: (f: (s: AppState) => AppState) => void; signedIn: boolean; onSignIn: () => void };

const MODE_LABEL = {
  server: "AI coach on (signed in).",
  key: "AI coach on (your API key).",
  offline: "Offline coach. Sign in to turn on the AI coach (or use your own Anthropic API key).",
};

export default function Coach({ state, setState, signedIn, onSignIn }: Props) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState(getApiKey());
  const [showKey, setShowKey] = useState(false);
  const [err, setErr] = useState("");
  const mode = coachMode(signedIn, key);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    const chat = [...state.chat, { role: "user" as const, content: text }];
    setState((s) => ({ ...s, chat }));
    setInput(""); setBusy(true); setErr("");
    try {
      const raw = mode === "offline" ? fallbackReply(text, state) : await askCoach(mode, key, state, chat);
      const { text: reply, note } = extractNote(raw);
      setState((s) => ({
        ...s,
        chat: [...chat, { role: "assistant", content: reply }],
        notes: note ? [...s.notes, note].slice(-20) : s.notes,
      }));
    } catch (e) {
      setErr(String(e instanceof Error ? e.message : e));
      setState((s) => ({ ...s, chat: [...chat, { role: "assistant", content: fallbackReply(text, state) }] }));
    } finally { setBusy(false); }
  }

  return (
    <section>
      <div className="card">
        <div className="row">
          <div className="grow muted">{MODE_LABEL[mode]}</div>
          {mode === "offline" && <button className="primary" onClick={onSignIn}>Sign in</button>}
          {!signedIn && <button className="ghost" onClick={() => setShowKey(!showKey)}>{showKey ? "Close" : "Own API key"}</button>}
          {state.chat.length > 0 && <button className="ghost" onClick={() => setState((s) => ({ ...s, chat: [] }))}>Clear chat</button>}
        </div>
        {showKey && !signedIn && (
          <div className="row" style={{ marginTop: 10 }}>
            <input className="grow" type="password" placeholder="sk-ant-…" value={key} onChange={(e) => setKey(e.target.value)} />
            <button className="primary" onClick={() => { setApiKey(key.trim()); setShowKey(false); }}>Save</button>
            <div className="muted" style={{ width: "100%" }}>Stored only in this browser and sent only to api.anthropic.com.</div>
          </div>
        )}
      </div>

      <div className="card">
        {state.chat.length === 0 && (
          <p className="muted">Try: &quot;Why did my calories drop?&quot; or &quot;I train Mon/Wed/Fri at a park with a pull-up bar.&quot;</p>
        )}
        {state.chat.map((m, i) => <div key={i} className={`msg ${m.role}`}>{m.content}</div>)}
        {busy && <div className="msg assistant muted">Coach is thinking…</div>}
        {err && <p className="muted" style={{ color: "#f0883e" }}>{err} — showing the offline coach instead.</p>}
        <div className="row" style={{ marginTop: 8 }}>
          <textarea className="grow" rows={2} value={input} onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder="Ask your coach…" />
          <button className="primary" disabled={busy || !input.trim()} onClick={send}>Send</button>
        </div>
      </div>

      <div className="card">
        <h2>What the coach knows about you</h2>
        {state.notes.length === 0 ? <p className="muted">Nothing yet. Tell it your schedule, equipment or goals.</p> : (
          <ul>{state.notes.map((n, i) => (
            <li key={i}>{n} <button className="ghost" style={{ padding: "0 6px" }} onClick={() => setState((s) => ({ ...s, notes: s.notes.filter((_, j) => j !== i) }))}>×</button></li>
          ))}</ul>
        )}
      </div>
    </section>
  );
}
