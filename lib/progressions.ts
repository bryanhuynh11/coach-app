// Skill ladders. Single source of truth for exercises and level-up rules.

export type Level = {
  name: string;
  /** Target reps per set (or seconds, for holds/rounds). */
  target: number;
  sets: number;
  unit: "reps" | "sec" | "rounds";
  cue: string;
};

export type Ladder = { id: string; title: string; levels: Level[] };

export const LADDERS: Ladder[] = [
  {
    id: "push",
    title: "Push",
    levels: [
      { name: "Incline push-up", target: 12, sets: 3, unit: "reps", cue: "Hands on a bench, body in one straight line." },
      { name: "Push-up", target: 12, sets: 3, unit: "reps", cue: "Elbows about 45°, chest to a fist's height off the floor." },
      { name: "Diamond push-up", target: 10, sets: 3, unit: "reps", cue: "Hands together under the chest, elbows tucked." },
      { name: "Archer push-up", target: 8, sets: 3, unit: "reps", cue: "Shift weight to one arm, the other stays straight." },
      { name: "Pseudo-planche push-up", target: 8, sets: 3, unit: "reps", cue: "Hands by the hips, lean forward past the wrists." },
      { name: "One-arm push-up", target: 5, sets: 3, unit: "reps", cue: "Feet wide, squeeze glutes, don't rotate." },
    ],
  },
  {
    id: "pull",
    title: "Pull",
    levels: [
      { name: "Dead hang", target: 30, sets: 3, unit: "sec", cue: "Active shoulders, ribs down." },
      { name: "Scapular pull", target: 10, sets: 3, unit: "reps", cue: "Arms straight; pull the shoulder blades down." },
      { name: "Negative pull-up", target: 5, sets: 3, unit: "reps", cue: "Jump to the top, lower over 5 seconds." },
      { name: "Pull-up", target: 8, sets: 3, unit: "reps", cue: "Chin over the bar, full hang at the bottom." },
      { name: "L-sit pull-up", target: 6, sets: 3, unit: "reps", cue: "Legs straight out in front the whole rep." },
      { name: "Archer pull-up", target: 4, sets: 3, unit: "reps", cue: "Pull to one hand, the other arm slides straight." },
    ],
  },
  {
    id: "legs",
    title: "Legs",
    levels: [
      { name: "Bodyweight squat", target: 20, sets: 3, unit: "reps", cue: "Hips below the knees, heels down." },
      { name: "Split squat", target: 12, sets: 3, unit: "reps", cue: "Back knee just kisses the floor." },
      { name: "Bulgarian split squat", target: 12, sets: 3, unit: "reps", cue: "Rear foot on a bench, torso tall." },
      { name: "Shrimp squat", target: 6, sets: 3, unit: "reps", cue: "Hold the back foot, knee to the floor." },
      { name: "Pistol squat", target: 5, sets: 3, unit: "reps", cue: "Free leg straight out, control the bottom." },
    ],
  },
  {
    id: "core",
    title: "Core",
    levels: [
      { name: "Plank", target: 60, sets: 3, unit: "sec", cue: "Squeeze glutes, push the floor away." },
      { name: "Hollow body hold", target: 30, sets: 3, unit: "sec", cue: "Lower back glued to the floor." },
      { name: "Hanging knee raise", target: 12, sets: 3, unit: "reps", cue: "No swinging; curl the pelvis up." },
      { name: "L-sit (tuck)", target: 15, sets: 3, unit: "sec", cue: "Shoulders depressed, knees to chest." },
      { name: "L-sit", target: 15, sets: 3, unit: "sec", cue: "Legs straight and level with the floor." },
    ],
  },
  {
    id: "conditioning",
    title: "MMA conditioning",
    levels: [
      { name: "Shadowboxing (2 min rounds)", target: 3, sets: 1, unit: "rounds", cue: "Stay in stance, move your head, 1 min rest." },
      { name: "Shadowboxing + sprawls (3 min rounds)", target: 3, sets: 1, unit: "rounds", cue: "5 sprawls every 30 seconds." },
      { name: "Bag or shadow (3 min rounds)", target: 5, sets: 1, unit: "rounds", cue: "Fight pace, 1 min rest." },
      { name: "Fight-pace circuit (5 min rounds)", target: 3, sets: 1, unit: "rounds", cue: "Strikes, sprawls, burpees; 1 min rest." },
    ],
  },
];

export type SessionLog = {
  date: string; // ISO
  ladderId: string;
  level: number;
  results: number[]; // one entry per set
};

/** A set of results passes a level when every required set meets the target. */
export function passesLevel(level: Level, results: number[]): boolean {
  if (results.length < level.sets) return false;
  return results.slice(0, level.sets).every((r) => r >= level.target);
}

/**
 * Returns the new level index after logging a session.
 * Rule: pass the level in 2 separate sessions to unlock the next one.
 */
export function nextLevel(
  ladder: Ladder,
  current: number,
  history: SessionLog[],
): number {
  const level = ladder.levels[current];
  if (!level) return current;
  const passes = history.filter(
    (s) => s.ladderId === ladder.id && s.level === current && passesLevel(level, s.results),
  ).length;
  if (passes >= 2 && current < ladder.levels.length - 1) return current + 1;
  return current;
}

export function getLadder(id: string): Ladder | undefined {
  return LADDERS.find((l) => l.id === id);
}
