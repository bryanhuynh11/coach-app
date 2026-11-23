"use client";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase.ts";

export type AuthMode = "signin" | "signup" | "reset" | "newpass" | null;

type Props = {
  session: Session | null;
  syncMsg: string;
  mode: AuthMode;
  setMode: (m: AuthMode) => void;
  onSignedOut: () => void;
};

const TITLES: Record<Exclude<AuthMode, null>, string> = {
  signin: "Sign in",
  signup: "Create your account",
  reset: "Reset your password",
  newpass: "Choose a new password",
};

function friendly(msg: string): string {
  if (/invalid login credentials/i.test(msg)) return "Wrong email or password.";
  if (/email not confirmed/i.test(msg)) return "Confirm your email first: check your inbox for the link we sent.";
  if (/already registered/i.test(msg)) return "That email already has an account. Sign in instead.";
  if (/rate limit/i.test(msg)) return "Too many emails sent recently. Wait a bit and try again.";
  return msg;
}

export default function AuthMenu({ session, syncMsg, mode, setMode, onSignedOut }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);
  const [menu, setMenu] = useState(false);

  useEffect(() => { setMsg(null); setPassword(""); setConfirm(""); }, [mode]);

  const redirect = () => window.location.href.split("#")[0].split("?")[0];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !mode) return;
    if ((mode === "signup" || mode === "newpass") && password.length < 8) return setMsg({ text: "Use at least 8 characters." });
    if ((mode === "signup" || mode === "newpass") && password !== confirm) return setMsg({ text: "Passwords don't match." });
    setBusy(true); setMsg(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        setMode(null);
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(), password, options: { emailRedirectTo: redirect() },
        });
        if (error) throw error;
        if (data.session) setMode(null);
        else setMsg({ ok: true, text: "Almost done: check your email and click the confirmation link, then sign in here." });
      } else if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: redirect() });
        if (error) throw error;
        setMsg({ ok: true, text: "If that email has an account, a reset link is on its way." });
      } else if (mode === "newpass") {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setMode(null);
      }
    } catch (err) {
      setMsg({ text: friendly(err instanceof Error ? err.message : String(err)) });
    } finally {
      setBusy(false);
    }
  }

  async function magicLink() {
    if (!supabase || !email.trim()) return setMsg({ text: "Enter your email first." });
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirect(), shouldCreateUser: false } });
    setBusy(false);
    setMsg(error ? { text: friendly(error.message) } : { ok: true, text: "Check your email for a sign-in link." });
  }

  return (
    <div className="authmenu">
      {session ? (
        <div className="who">
          <button className="ghost" onClick={() => setMenu(!menu)}>
            {session.user.email?.split("@")[0]} ▾
          </button>
          {menu && (
            <div className="dropdown">
              <div className="muted">{session.user.email}</div>
              {syncMsg && <div className="muted">{syncMsg}</div>}
              <button className="ghost" onClick={async () => { setMenu(false); await supabase?.auth.signOut(); onSignedOut(); }}>Sign out</button>
            </div>
          )}
        </div>
      ) : (
        <div className="row" style={{ gap: 6 }}>
          <button className="ghost" onClick={() => setMode("signin")}>Sign in</button>
          <button className="primary" onClick={() => setMode("signup")}>Sign up</button>
        </div>
      )}

      {mode && (
        <div className="overlay" onClick={() => setMode(null)}>
          <div className="modal card" onClick={(e) => e.stopPropagation()}>
            <div className="row">
              <h2 className="grow" style={{ margin: 0 }}>{TITLES[mode]}</h2>
              <button className="ghost" aria-label="Close" onClick={() => setMode(null)}>✕</button>
            </div>

            {!supabase ? (
              <p className="muted">
                Accounts aren&apos;t switched on for this site yet. Your data still saves in this browser, and the coach
                works with your own API key (Coach tab).
              </p>
            ) : (
              <form onSubmit={submit} className="authform">
                {mode !== "newpass" && (
                  <label>Email<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
                )}
                {mode !== "reset" && (
                  <label>{mode === "newpass" ? "New password" : "Password"}
                    <input type="password" required autoComplete={mode === "signin" ? "current-password" : "new-password"}
                      value={password} onChange={(e) => setPassword(e.target.value)} />
                  </label>
                )}
                {(mode === "signup" || mode === "newpass") && (
                  <label>Confirm password<input type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label>
                )}
                {msg && <p className={msg.ok ? "toast" : "error"} style={{ margin: 0 }}>{msg.text}</p>}
                <button className="primary" type="submit" disabled={busy}>
                  {busy ? "…" : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : mode === "reset" ? "Send reset link" : "Save password"}
                </button>
                {mode === "signin" && (
                  <div className="row muted" style={{ justifyContent: "space-between" }}>
                    <button type="button" className="link" onClick={() => setMode("reset")}>Forgot password?</button>
                    <button type="button" className="link" onClick={magicLink}>Email me a sign-in link</button>
                  </div>
                )}
                <div className="muted">
                  {mode === "signup"
                    ? <>Already have an account? <button type="button" className="link" onClick={() => setMode("signin")}>Sign in</button></>
                    : mode === "signin"
                      ? <>New here? <button type="button" className="link" onClick={() => setMode("signup")}>Create an account</button></>
                      : mode === "reset"
                        ? <button type="button" className="link" onClick={() => setMode("signin")}>Back to sign in</button>
                        : null}
                </div>
                {mode === "signup" && <p className="muted" style={{ margin: 0 }}>Your training data in this browser moves into your account when you sign in.</p>}
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
