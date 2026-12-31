import { guessGroceryAisle } from "@/lib/assistant";
import { GroceryAisle } from "@/types/planner";

const EXTRA_AISLE_KEYWORDS: Record<string, GroceryAisle> = {
  spinach: "Produce",
  tomato: "Produce",
  banana: "Produce",
  onion: "Produce",
  avocado: "Produce",
  veggie: "Produce",
  salad: "Produce",
  greens: "Produce",
  fruit: "Produce",
  berry: "Produce",
  berries: "Produce",
  herb: "Produce",
  citrus: "Produce",
  peanut: "Produce",
  milk: "Dairy",
  yogurt: "Dairy",
  curd: "Dairy",
  cheese: "Dairy",
  paneer: "Dairy",
  omelette: "Dairy",
  egg: "Dairy",
  oats: "Pantry",
  rice: "Pantry",
  lentil: "Pantry",
  dal: "Pantry",
  olive: "Pantry",
  chia: "Pantry",
  quinoa: "Pantry",
  chickpea: "Pantry",
  pasta: "Pantry",
  pesto: "Pantry",
  bread: "Pantry",
  sourdough: "Pantry",
  toast: "Pantry",
  almond: "Pantry",
  poha: "Pantry",
  khichdi: "Pantry",
  tofu: "Pantry",
  tea: "Pantry",
  coffee: "Pantry",
  latte: "Dairy",
  chocolate: "Pantry",
};

/**
 * Map a single ingredient phrase to a GroceryAisle.
 */
export function inferAisle(ingredient: string): GroceryAisle {
  const lower = ingredient.toLowerCase();
  const matched = Object.keys(EXTRA_AISLE_KEYWORDS).find((k) =>
    lower.includes(k)
  );
  if (matched) return EXTRA_AISLE_KEYWORDS[matched];
  return guessGroceryAisle(ingredient);
}

/**
 * Split meal text like "Oats with banana & chia" or "Roasted veggies, dal"
 * into clean discrete grocery ingredient items.
 */
export function splitMealIngredients(mealText: string): string[] {
  const normalized = mealText
    .replace(/\bwith\b/gi, ",")
    .replace(/&|\+|\/|\band\b/gi, ",");
  return normalized
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length >= 2)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1));
}
