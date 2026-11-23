// General, non-medical calorie and protein targets.

export type Goal = "cut" | "maintain" | "build";

export type Targets = { calories: number; proteinG: number; carbsG: number; fatG: number };

/**
 * Rough maintenance estimate for an active person: bodyweight (lb) x 15.
 * Cut = -400 kcal, build = +250 kcal, plus the app's trend adjustment (capped at ±600).
 * Calories never go below bodyweight x 11. Protein 0.8 g per lb, fat 25% of calories.
 */
export function targetsFor(weightLb: number, goal: Goal, adjust = 0): Targets {
  const maintenance = Math.round(weightLb * 15);
  const delta = goal === "cut" ? -400 : goal === "build" ? 250 : 0;
  const adj = Math.max(-600, Math.min(600, adjust));
  const calories = Math.max(Math.round(weightLb * 11), maintenance + delta + adj);
  const proteinG = Math.round(weightLb * 0.8);
  const fatG = Math.round((calories * 0.25) / 9);
  const carbsG = Math.max(0, Math.round((calories - proteinG * 4 - fatG * 9) / 4));
  return { calories, proteinG, carbsG, fatG };
}

export type Meal = { name: string; share: number; idea: string };

export const MEAL_TEMPLATE: Meal[] = [
  { name: "Breakfast", share: 0.25, idea: "Eggs or Greek yogurt, oats, fruit" },
  { name: "Lunch", share: 0.3, idea: "Rice, chicken thigh, vegetables (prep 4 boxes on Sunday)" },
  { name: "Pre-training", share: 0.1, idea: "Banana + whey or a rice cake with honey" },
  { name: "Dinner", share: 0.35, idea: "Lean beef or salmon, potatoes, greens" },
];

export function mealSplit(t: Targets) {
  return MEAL_TEMPLATE.map((m) => ({
    ...m,
    calories: Math.round(t.calories * m.share),
    proteinG: Math.round(t.proteinG * m.share),
  }));
}

export const PREP_STEPS = [
  "Sunday: cook 2 lb chicken thigh and 6 cups of rice; roast 2 trays of vegetables.",
  "Portion into 4 lunch boxes; refrigerate, eat within 4 days.",
  "Wednesday: second, smaller prep (ground beef or salmon) for the rest of the week.",
  "Keep fast backups: Greek yogurt, eggs, canned tuna, frozen vegetables.",
];
