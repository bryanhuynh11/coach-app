"use client";
import { useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase.ts";

type Props = { session: Session | null; syncMsg: string; onSignedOut: () => void };

export default function AuthBar({ session, syncMsg, onSignedOut }: Props) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  if (!supabase) return null; // accounts not configured in this build

  if (session) {
    return (
      <div className="card row authbar">
        <div className="grow muted">Signed in as <b>{session.user.email}</b>{syncMsg ? ` · ${syncMsg}` : ""}</div>
        <button className="ghost" onClick={async () => { await supabase!.auth.signOut(); onSignedOut(); }}>Sign out</button>
      </div>
    );
  }

  async function send() {
    if (!email.trim()) return;
    setBusy(true); setMsg("");
    const { error } = await supabase!.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.href.split("#")[0] },
    });
    setBusy(false);
    setMsg(error ? `Couldn't send: ${error.message}` : "Check your email for a sign-in link.");
  }

  return (
    <div className="card authbar">
      <div className="row">
        <span className="muted grow">Sign in to sync across devices and use the AI coach with no API key.</span>
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        <input className="grow" type="email" placeholder="you@example.com" value={email}
          onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") send(); }} />
        <button className="primary" disabled={busy || !email.trim()} onClick={send}>Email me a link</button>
      </div>
      {msg && <p className="muted" style={{ margin: "8px 0 0" }}>{msg}</p>}
    </div>
  );
}
