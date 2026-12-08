"use client";
import { levelInfo, streak, totalXp, XP_PER_LEVEL } from "../lib/gamify.ts";
import type { AppState } from "../lib/storage.ts";

/** Top bar: level badge, rank, XP to next level and training streak. */
export default function Hud({ state }: { state: AppState }) {
  const xp = totalXp(state.history);
  const { level, into, rank } = levelInfo(xp);
  const today = new Date().toISOString().slice(0, 10);
  const st = streak(state.history.map((h) => h.date), today);
  return (
    <div className="hud">
      <svg className="badge" viewBox="0 0 44 50" aria-hidden="true">
        <path d="M22 2 41 9v15c0 12-8 20-19 24C11 44 3 36 3 24V9z" fill="#2a1214" stroke="var(--gold)" strokeWidth="2.5" />
        <text x="22" y="31" textAnchor="middle" fontWeight="700" fontSize="17" fill="var(--gold)">{level}</text>
      </svg>
      <div>
        <b>{rank}</b>
        <div className="muted">Lv {level} · {xp} XP total</div>
      </div>
      <div className="xp grow">
        <div className="muted xprow"><span>XP to Lv {level + 1}</span><span>{into} / {XP_PER_LEVEL}</span></div>
        <div className="bar xpbar"><div style={{ width: `${(into / XP_PER_LEVEL) * 100}%` }} /></div>
      </div>
      <div className="streak" title="Days trained in a row">
        <svg width="20" height="24" viewBox="0 0 22 26" aria-hidden="true"><path d="M11 1c1 5 7 7 7 14a7 7 0 0 1-14 0c0-4 2-6 3-8 0 3 1 4 2 4 0-4 0-7 2-10z" fill="var(--accent)" /><path d="M11 12c1 3 4 4 4 7a4 4 0 0 1-8 0c0-2 1-3 2-4 0 1 1 2 1 2 0-2 0-3 1-5z" fill="var(--gold)" /></svg>
        {st}-day streak
      </div>
    </div>
  );
}
