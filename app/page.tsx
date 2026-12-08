"use client";
import { useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { load, save, pickNewer, EMPTY, type AppState } from "../lib/storage.ts";
import { supabase } from "../lib/supabase.ts";
import { fetchRemote, pushRemote } from "../lib/sync.ts";
import Tracker from "../components/Tracker";
import Plan from "../components/Plan";
import Timer from "../components/Timer";
import Meals from "../components/Meals";
import Coach from "../components/Coach";
import Hud from "../components/Hud";
import AuthMenu, { type AuthMode } from "../components/AuthMenu";

const TABS = ["Train", "Plan", "Timer", "Meals", "Coach"] as const;

export default function Home() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Train");
  const [state, setState] = useState<AppState>(EMPTY);
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [syncMsg, setSyncMsg] = useState("");
  const [authMode, setAuthMode] = useState<AuthMode>(null);
  const syncedFor = useRef<string | null>(null);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userId = session?.user.id ?? null;

  useEffect(() => {
    setState(load());
    setReady(true);
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === "PASSWORD_RECOVERY") setAuthMode("newpass");
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // On sign-in: reconcile this browser's data with the account's data.
  useEffect(() => {
    if (!ready || !userId || syncedFor.current === userId) return;
    (async () => {
      try {
        setSyncMsg("Syncing…");
        const local = load();
        const remote = await fetchRemote(userId);
        if (pickNewer(local, remote) === "remote" && remote) {
          setState(remote);
        } else {
          await pushRemote(userId, local);
        }
        syncedFor.current = userId;
        setSyncMsg("Synced");
      } catch (e) {
        setSyncMsg(`Sync failed: ${e instanceof Error ? e.message : String(e)}`);
      }
    })();
  }, [ready, userId]);

  // Save every change locally; when signed in, push to the account (debounced).
  useEffect(() => {
    if (!ready) return;
    const stamped = save(state);
    if (userId && syncedFor.current === userId) {
      if (pushTimer.current) clearTimeout(pushTimer.current);
      pushTimer.current = setTimeout(() => {
        pushRemote(userId, stamped)
          .then(() => setSyncMsg("Synced"))
          .catch((e) => setSyncMsg(`Sync failed: ${e instanceof Error ? e.message : String(e)}`));
      }, 1500);
    }
  }, [state, ready, userId]);

  function signedOut() {
    syncedFor.current = null;
    setSyncMsg("");
  }

  return (
    <main>
      <header className="top">
        <div>
          <h1>Coach</h1>
          <p className="sub">Calisthenics &amp; MMA progression, meal plans, and an AI coach that learns you.</p>
        </div>
        <AuthMenu session={session} syncMsg={syncMsg} mode={authMode} setMode={setAuthMode} onSignedOut={signedOut} />
      </header>
      {ready && <Hud state={state} />}
      <div className="tabs">
        {TABS.map((t) => (
          <button key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>
      {!ready ? <p className="muted">Loading…</p> : (
        <>
          {tab === "Train" && <Tracker state={state} setState={setState} />}
          {tab === "Plan" && <Plan state={state} setState={setState} signedIn={!!session} onSignIn={() => setAuthMode("signin")} />}
          {tab === "Timer" && <Timer />}
          {tab === "Meals" && <Meals state={state} setState={setState} />}
          {tab === "Coach" && <Coach state={state} setState={setState} signedIn={!!session} onSignIn={() => setAuthMode("signin")} />}
        </>
      )}
      <p className="muted" style={{ marginTop: 32 }}>
        {session ? "Synced to your account" : "Your data stays in this browser"} · general fitness guidance, not medical advice ·{" "}
        <a href="https://github.com/bryanhuynh11/coach-app" style={{ color: "inherit" }}>source</a>
      </p>
    </main>
  );
}
