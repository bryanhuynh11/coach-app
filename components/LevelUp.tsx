"use client";
import type { Level } from "../lib/progressions.ts";

export type LevelUpInfo = { ladder: string; from: Level; to: Level; last: boolean };

/** Full-screen level-up moment after an unlock. */
export default function LevelUp({ info, onClose }: { info: LevelUpInfo; onClose: () => void }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="card modal lvup" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Level up">
        <div className="muted">{info.ladder} ladder</div>
        <div className="lvtitle">LEVEL UP</div>
        <p className="lvmove"><b>{info.from.name}</b> → <b className="gold">{info.to.name}</b></p>
        <p className="muted">{info.last ? "Top of the ladder. That's elite control." : "Two clean sessions. The next skill is yours to train."}</p>
        <p>New target: {info.to.sets} × {info.to.target} {info.to.unit}. Cue: {info.to.cue}</p>
        <button className="primary big" onClick={onClose}>Keep training</button>
      </div>
    </div>
  );
}
