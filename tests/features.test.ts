import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, suggestAdjustment, twoWeekChange, upsertEntry, windowAverage, type WeightEntry } from "../lib/weight.ts";
import { PRESETS, cueFor, timerAt, totalDuration, formatClock } from "../lib/timer.ts";
import { defaultProgram, parseProgram, programRequest } from "../lib/program.ts";
import { targetsFor } from "../lib/nutrition.ts";
import { pickNewer, EMPTY } from "../lib/storage.ts";
import { buildAthleteContext } from "../lib/coachPrompt.ts";

const TODAY = "2026-11-22";
/** Daily weigh-ins for `days` days ending today, starting at `start` and changing `perDay`. */
function series(days: number, start: number, perDay: number): WeightEntry[] {
  return Array.from({ length: days }, (_, i) => ({ date: addDays(TODAY, i - days + 1), lb: Math.round((start + perDay * i) * 10) / 10 }));
}

// ---- weight ----
test("upsertEntry replaces same-day entry and sorts", () => {
  const e = upsertEntry([{ date: "2026-11-20", lb: 180 }, { date: "2026-11-18", lb: 181 }], { date: "2026-11-20", lb: 179 });
  assert.deepEqual(e.map((x) => x.date), ["2026-11-18", "2026-11-20"]);
  assert.equal(e[1].lb, 179);
});

test("windowAverage needs enough weigh-ins", () => {
  assert.equal(windowAverage([{ date: TODAY, lb: 180 }], TODAY), null);
  assert.equal(windowAverage(series(7, 180, 0), TODAY), 180);
});

test("cut that stalls gets -200", () => {
  const s = suggestAdjustment(series(21, 180, 0), "cut", TODAY);
  assert.equal(s?.delta, -200);
});

test("cut that is dropping gets no change", () => {
  assert.equal(suggestAdjustment(series(21, 182, -0.1), "cut", TODAY), null); // ~-1.4 lb / 2 wks
});

test("build that isn't gaining gets +200", () => {
  assert.equal(suggestAdjustment(series(21, 170, 0), "build", TODAY)?.delta, 200);
});

test("maintain only reacts to big swings", () => {
  assert.equal(suggestAdjustment(series(21, 175, 0.05), "maintain", TODAY), null);
  assert.equal(suggestAdjustment(series(21, 175, 0.2), "maintain", TODAY)?.delta, -200);
});

test("no suggestion within 14 days of the last adjustment, and capped at -600", () => {
  const w = series(21, 180, 0);
  assert.equal(suggestAdjustment(w, "cut", TODAY, -200, addDays(TODAY, -5)), null);
  assert.equal(suggestAdjustment(w, "cut", TODAY, -600), null);
  assert.equal(suggestAdjustment(w, "cut", TODAY, -500)?.delta, -100);
});

test("twoWeekChange is null without history", () => {
  assert.equal(twoWeekChange(series(7, 180, 0), TODAY), null);
});

test("targets include the adjustment but never drop below bodyweight x 11", () => {
  assert.equal(targetsFor(180, "cut", -200).calories, 180 * 15 - 400 - 200);
  assert.equal(targetsFor(180, "maintain", -9999).calories, 180 * 15 - 600); // capped at -600
  assert.equal(targetsFor(180, "cut", -9999).calories, 180 * 11); // floor wins
  assert.equal(targetsFor(120, "cut", -600).calories, 120 * 11);
});

// ---- timer ----
test("timer phases", () => {
  const c = PRESETS[0].config; // 5 x 180 / 120
  assert.equal(totalDuration(c), 5 * 180 + 4 * 120);
  assert.deepEqual(timerAt(c, 0), { phase: "round", round: 1, remaining: 180 });
  assert.deepEqual(timerAt(c, 200), { phase: "rest", round: 1, remaining: 100 });
  assert.deepEqual(timerAt(c, 300), { phase: "round", round: 2, remaining: 180 });
  assert.equal(timerAt(c, totalDuration(c) - 1).phase, "round"); // no rest after the last round
  assert.equal(timerAt(c, totalDuration(c)).phase, "done");
});

test("timer cues", () => {
  const c = PRESETS[0].config;
  assert.equal(cueFor(c, null, timerAt(c, 0)), "start");
  assert.equal(cueFor(c, timerAt(c, 179.9), timerAt(c, 180.1)), "rest");
  assert.equal(cueFor(c, timerAt(c, 169.9), timerAt(c, 170.1)), "warn");
  assert.equal(cueFor(c, timerAt(c, 100), timerAt(c, 100.2)), null);
  assert.equal(formatClock(65.2), "1:06");
});

// ---- program ----
const levels = { push: 1, pull: 3 };

test("default program alternates splits and uses current levels", () => {
  const p = defaultProgram(levels, ["Fri", "Mon", "Wed"], "t");
  assert.deepEqual(p.days.map((d) => d.day), ["Mon", "Wed", "Fri"]);
  assert.equal(p.days[0].items[0].exercise, "Push-up");
  assert.equal(p.days[0].items[1].exercise, "Pull-up");
  assert.equal(p.days[1].items[0].ladderId, "legs");
});

test("parseProgram fills ladder items from levels, ignoring what the model wrote", () => {
  const raw = `Here you go:\n{"days":[{"day":"Mon","focus":"Upper","items":[{"ladderId":"push","exercise":"One-arm push-up","sets":9,"notes":"slow"},{"exercise":"Jump rope","sets":1,"target":5,"unit":"min"}]},{"day":"Sun","items":[{"ladderId":"legs"}]}]}`;
  const p = parseProgram(raw, levels, ["Mon", "Wed"], "t")!;
  assert.equal(p.source, "coach");
  assert.equal(p.days.length, 1); // Sun isn't a training day
  assert.equal(p.days[0].items[0].exercise, "Push-up");
  assert.equal(p.days[0].items[0].sets, 3);
  assert.equal(p.days[0].items[0].notes, "slow");
  assert.equal(p.days[0].items[1].unit, "min");
});

test("parseProgram caps extras, drops bad items, rejects junk", () => {
  const raw = JSON.stringify({ days: [{ day: "Mon", items: [
    { exercise: "A", sets: 1, target: 1 }, { exercise: "B", sets: 99, target: 10, unit: "parsecs" },
    { exercise: "C", sets: 1, target: 1 }, { ladderId: "nope" }, { exercise: "", sets: 1, target: 1 },
  ] }] });
  const p = parseProgram(raw, {}, ["Mon"], "t")!;
  assert.deepEqual(p.days[0].items.map((i) => i.exercise), ["A", "B"]);
  assert.equal(p.days[0].items[1].sets, 6);
  assert.equal(p.days[0].items[1].unit, "reps");
  assert.equal(parseProgram("no json here", {}, ["Mon"]), null);
  assert.equal(parseProgram('{"days":[]}', {}, ["Mon"]), null);
});

test("programRequest names the days", () => {
  assert.match(programRequest(["Wed", "Mon"]), /Training days: Mon, Wed\./);
});

// ---- sync + prompt ----
test("pickNewer", () => {
  const remote = { ...EMPTY, history: [{ date: "x", ladderId: "push", level: 0, results: [1] }], updatedAt: "2026-11-20" };
  assert.equal(pickNewer(EMPTY, remote), "remote");
  assert.equal(pickNewer({ ...remote, updatedAt: "2026-11-21" }, remote), "local");
  assert.equal(pickNewer({ ...remote, updatedAt: "2026-11-19" }, remote), "remote");
  assert.equal(pickNewer(remote, null), "local");
});

test("athlete context includes weight trend and targets", () => {
  const ctx = buildAthleteContext({ ...EMPTY, goal: "cut", weights: series(7, 180, 0), calorieAdjust: -200 }, TODAY);
  assert.match(ctx, /7-day average bodyweight 180 lb/);
  assert.match(ctx, /2100 kcal/);
  assert.match(ctx, /adjustment -200 kcal/);
});
