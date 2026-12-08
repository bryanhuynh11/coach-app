import { test } from "node:test";
import assert from "node:assert/strict";
import { sessionXp, totalXp, levelInfo, streak, dailyXp } from "../lib/gamify.ts";
import { readiness, advice, upsertCheckIn } from "../lib/checkin.ts";
import { makeCombo, comboEvery, spoken } from "../lib/combos.ts";

// ---- XP and rank ----
test("clean session earns more XP than a missed one", () => {
  const clean = sessionXp({ date: "2026-12-07", ladderId: "push", level: 1, results: [12, 12, 12] });
  const short = sessionXp({ date: "2026-12-07", ladderId: "push", level: 1, results: [12, 12, 8] });
  assert.equal(clean, 20 + 36 + 25 + 5);
  assert.ok(clean > short);
});

test("holds and rounds are scaled, unknown ladders earn nothing", () => {
  assert.equal(sessionXp({ date: "x", ladderId: "core", level: 0, results: [30, 30, 30] }), 20 + 30 + 0);
  assert.equal(sessionXp({ date: "x", ladderId: "conditioning", level: 0, results: [3] }), 20 + 105 + 25);
  assert.equal(sessionXp({ date: "x", ladderId: "nope", level: 0, results: [99] }), 0);
});

test("levels and ranks", () => {
  assert.deepEqual(levelInfo(0), { level: 1, into: 0, rank: "Rookie" });
  assert.equal(levelInfo(400 * 5).rank, "Contender");
  assert.equal(levelInfo(400 * 14 + 10).rank, "Champion");
  assert.equal(totalXp([]), 0);
});

test("streak counts back from today or yesterday", () => {
  assert.equal(streak(["2026-12-05", "2026-12-06", "2026-12-07T10:00:00Z"], "2026-12-07"), 3);
  assert.equal(streak(["2026-12-05", "2026-12-06"], "2026-12-07"), 2);
  assert.equal(streak(["2026-12-04"], "2026-12-07"), 0);
});

test("dailyXp covers 12 weeks ending today", () => {
  const d = dailyXp([{ date: "2026-12-07T01:00:00Z", ladderId: "push", level: 0, results: [12, 12, 12] }], "2026-12-07");
  assert.equal(d.length, 84);
  assert.equal(d[83].date, "2026-12-07");
  assert.ok(d[83].xp > 0);
});

// ---- check-in ----
test("readiness and advice bands", () => {
  assert.equal(readiness({ date: "d", sleep: 5, soreness: 1, energy: 5 }), 100);
  assert.equal(readiness({ date: "d", sleep: 1, soreness: 5, energy: 1 }), 0);
  assert.equal(advice(80).level, "full");
  assert.equal(advice(50).level, "normal");
  assert.equal(advice(20).level, "easy");
});

test("one check-in per day, values clamped", () => {
  const a = upsertCheckIn([], { date: "2026-12-07", sleep: 9, soreness: 0, energy: 3 });
  const b = upsertCheckIn(a, { date: "2026-12-07", sleep: 2, soreness: 2, energy: 2 });
  assert.deepEqual(a[0], { date: "2026-12-07", sleep: 5, soreness: 1, energy: 3 });
  assert.equal(b.length, 1);
  assert.equal(b[0].sleep, 2);
});

// ---- combos ----
test("combos start with a punch, never repeat a move back to back, and fit the level", () => {
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let lv = 0; lv < 3; lv++) {
    for (let i = 0; i < 200; i++) {
      const c = makeCombo(lv, rand);
      assert.ok(c[0] === "1" || c[0] === "2");
      assert.ok(c.length >= 2 && c.length <= lv + 3);
      for (let j = 1; j < c.length; j++) assert.notEqual(c[j], c[j - 1]);
      if (lv === 0) assert.ok(c.every((m) => ["1", "2", "3", "4"].includes(m)));
    }
  }
  assert.equal(spoken(["1", "2", "slip"]), "jab, cross, slip");
  assert.deepEqual([0, 1, 2].map(comboEvery), [8, 6, 5]);
});
