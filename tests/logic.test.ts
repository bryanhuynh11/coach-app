import { test } from "node:test";
import assert from "node:assert/strict";
import { LADDERS, passesLevel, nextLevel, type SessionLog } from "../lib/progressions.ts";
import { targetsFor } from "../lib/nutrition.ts";
import { extractNote } from "../lib/coachPrompt.ts";

const push = LADDERS.find((l) => l.id === "push")!;

test("passesLevel requires every set at target", () => {
  assert.equal(passesLevel(push.levels[0], [12, 12, 12]), true);
  assert.equal(passesLevel(push.levels[0], [12, 12, 11]), false);
  assert.equal(passesLevel(push.levels[0], [15, 15]), false);
});

test("nextLevel unlocks after two passing sessions", () => {
  const pass: SessionLog = { date: "2026-11-15", ladderId: "push", level: 0, results: [12, 12, 12] };
  assert.equal(nextLevel(push, 0, [pass]), 0);
  assert.equal(nextLevel(push, 0, [pass, { ...pass, date: "2026-11-17" }]), 1);
});

test("nextLevel never goes past the top level", () => {
  const top = push.levels.length - 1;
  const s: SessionLog = { date: "x", ladderId: "push", level: top, results: [9, 9, 9] };
  assert.equal(nextLevel(push, top, [s, s]), top);
});

test("nutrition targets", () => {
  const t = targetsFor(170, "maintain");
  assert.equal(t.calories, 2550);
  assert.equal(t.proteinG, 136);
  assert.ok(targetsFor(170, "cut").calories < t.calories);
});

test("extractNote pulls the trailing NOTE line", () => {
  const r = extractNote("Good work.\nNOTE: trains Mon/Wed/Fri, has a pull-up bar");
  assert.equal(r.text, "Good work.");
  assert.equal(r.note, "trains Mon/Wed/Fri, has a pull-up bar");
  assert.equal(extractNote("Just text").note, undefined);
});
