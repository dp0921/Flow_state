"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Check,
  Plus,
  ShoppingBasket,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { guessGroceryAisle } from "@/lib/assistant";
import { formatToolbarDate, shiftDateKey } from "@/lib/date";
import { formatItemCount } from "@/lib/formatters";
import { inferAisle, splitMealIngredients } from "@/lib/mealIngredients";
import { SPATIAL_SPRING, TACTILE_SPRING } from "@/lib/spatial/springs";
import { useActivePlanner } from "@/store/PlannerContext";
import { useUndoToast } from "@/store/UndoToastContext";
import { GroceryAisle } from "@/types/planner";

const AISLES: GroceryAisle[] = ["Produce", "Dairy", "Pantry", "Other"];

export function GroceriesMealsView() {
  const planner = useActivePlanner();
  const { runWithUndo } = useUndoToast();
  const prefersReduced = useReducedMotion();

  const [itemName, setItemName] = useState("");
  const [itemQty, setItemQty] = useState("1");
  const [aisleInput, setAisleInput] = useState<GroceryAisle | "auto">("auto");

  const groceries = planner.groceries ?? [];
  const checkedCount = groceries.filter((g) => g.done).length;
  const pct =
    groceries.length > 0
      ? Math.round((checkedCount / groceries.length) * 100)
      : 0;

  // Compute Monday..Sunday week containing selectedDate
  const selectedObj = new Date(`${planner.selectedDate}T12:00:00`);
  const jsDay = selectedObj.getDay();
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const mondayKey = shiftDateKey(planner.selectedDate, mondayOffset);
  const weekDays = Array.from({ length: 7 }, (_, i) => shiftDateKey(mondayKey, i));

  const mealPlans = planner.mealPlans ?? [];
  const [mealPushNotice, setMealPushNotice] = useState<string | null>(null);

  const pushMealsToGroceries = (daysToPush: typeof weekDays) => {
    const existingNames = new Set(
      groceries.map((g) => g.name.trim().toLowerCase())
    );
    const addedNames: string[] = [];

    for (const dateKey of daysToPush) {
      const row = mealPlans.find((m) => m.date === dateKey);
      if (!row) continue;
      const texts = [row.breakfast, row.lunch, row.dinner, row.snack].filter(
        Boolean
      );
      for (const meal of texts) {
        for (const ingredient of splitMealIngredients(meal)) {
          const normalized = ingredient.toLowerCase();
          if (existingNames.has(normalized)) continue;
          existingNames.add(normalized);
          planner.addGrocery({
            name: ingredient,
            qty: "1",
            category: inferAisle(ingredient),
            done: false,
          });
          addedNames.push(ingredient);
        }
      }
    }

    setMealPushNotice(
      addedNames.length > 0
        ? `Sent ${addedNames.length} ingredient${addedNames.length === 1 ? "" : "s"} to Groceries ✓`
        : "All meal ingredients are already in Groceries."
    );
    window.setTimeout(() => setMealPushNotice(null), 3000);
  };

  const handleAddGrocery = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = itemName.trim();
    if (!trimmed) return;
    const category = aisleInput === "auto" ? guessGroceryAisle(trimmed) : aisleInput;
    planner.addGrocery({
      name: trimmed,
      qty: itemQty.trim() || "1",
      category,
      done: false,
    });
    setItemName("");
    setItemQty("1");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      {/* Grocery Checklist */}
      <section className="obsidian-glass rounded-2xl p-4 md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <motion.span
                key={`basket-${checkedCount}`}
                initial={prefersReduced ? false : { scale: 1.24, rotate: -6 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={TACTILE_SPRING}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-300/25 bg-gradient-to-br from-amber-400/20 to-white/5 shadow-[0_6px_16px_-6px_rgba(217,142,74,0.45)]"
              >
                <ShoppingBasket className="h-4.5 w-4.5 text-[var(--accent-soft)]" />
              </motion.span>
              <div>
                <h2 className="font-heading text-2xl text-[var(--text-primary)]">
                  Groceries Checklist
                </h2>
                <p className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
                  {checkedCount} of {groceries.length} items in the basket ({pct}%)
                </p>
              </div>
            </div>
          </div>

          {checkedCount > 0 && (
            <button
              type="button"
              onClick={() =>
                runWithUndo(
                  `Cleared ${checkedCount} checked items`,
                  () => planner.clearCheckedGroceries()
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10"
            >
              Clear checked
            </button>
          )}
        </div>

        {/* Progress Bar */}
        <div className="mb-4 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[var(--status-success)] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Add Form */}
        <form
          onSubmit={handleAddGrocery}
          className="mb-5 flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="Add an item (e.g. Oat milk, Spinach, Olive oil)..."
            className="min-w-[180px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          <input
            type="text"
            value={itemQty}
            onChange={(e) => setItemQty(e.target.value)}
            placeholder="Qty"
            aria-label="Quantity"
            className="w-24 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          <select
            value={aisleInput}
            onChange={(e) =>
              setAisleInput(e.target.value as GroceryAisle | "auto")
            }
            aria-label="Grocery aisle"
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-secondary)]"
          >
            <option value="auto">Auto aisle</option>
            {AISLES.map((aisle) => (
              <option key={aisle} value={aisle}>
                {aisle}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>

        {/* Grouped Aisle Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {AISLES.map((aisle) => {
            const aisleItems = groceries.filter((g) => g.category === aisle);
            return (
              <motion.div
                key={aisle}
                whileHover={prefersReduced ? undefined : { y: -2 }}
                transition={SPATIAL_SPRING}
                className="rounded-xl border border-[var(--border-subtle)] border-t-white/15 bg-[var(--bg-input)]/90 p-3.5 shadow-[0_10px_24px_-14px_rgba(0,0,0,0.55)]"
              >
                <div className="mb-2.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {aisle}
                  </span>
                  <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
                    {formatItemCount(aisleItems.length)}
                  </span>
                </div>

                {aisleItems.length === 0 ? (
                  <p className="py-2 text-[11px] text-[var(--text-muted)]">
                    No {aisle.toLowerCase()} items yet.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {aisleItems.map((item) => (
                      <li
                        key={item.id}
                        className="group flex items-center justify-between gap-2 rounded-lg border border-transparent px-2 py-1.5 text-xs hover:border-[var(--border-subtle)] hover:bg-white/[0.03]"
                      >
                        <button
                          type="button"
                          onClick={() => planner.toggleGrocery(item.id)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        >
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              item.done
                                ? "border-[var(--status-success)] bg-[var(--status-success)] text-white"
                                : "border-[var(--border-strong)]"
                            }`}
                          >
                            {item.done && <Check className="h-2.5 w-2.5" />}
                          </span>
                          <span
                            className={`truncate ${
                              item.done
                                ? "text-[var(--text-muted)] line-through"
                                : "text-[var(--text-primary)]"
                            }`}
                          >
                            {item.name}
                          </span>
                        </button>

                        <div className="flex shrink-0 items-center gap-2">
                          <span className="tabular-nums rounded-md border border-[var(--border-subtle)] px-2 py-0.5 text-[10.5px] text-[var(--text-muted)]">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              runWithUndo(`Removed "${item.name}"`, () =>
                                planner.deleteGrocery(item.id)
                              )
                            }
                            aria-label={`Remove ${item.name}`}
                            className="rounded-md p-1 text-[var(--text-muted)] opacity-60 hover:bg-rose-500/15 hover:text-rose-300 group-hover:opacity-100"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Weekly Meal Planner Matrix */}
      <section className="obsidian-glass rounded-2xl p-4 md:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <UtensilsCrossed className="h-5 w-5 text-[var(--accent-soft)]" />
              <h2 className="font-heading text-2xl text-[var(--text-primary)]">
                Weekly Meal Planner
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Type directly into any meal cell — changes save automatically.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {mealPushNotice && (
              <span
                role="status"
                className="rounded-xl border border-[var(--status-success)]/40 bg-[var(--status-success)]/15 px-2.5 py-1 text-[11px] font-medium text-[var(--status-success)]"
              >
                {mealPushNotice}
              </span>
            )}
            <button
              type="button"
              onClick={() => pushMealsToGroceries(weekDays)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent-soft)]/40 bg-[var(--accent-primary)]/15 px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--accent-primary)]/25"
            >
              <ShoppingBasket className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
              Send Ingredients to Groceries
            </button>
            <span className="tabular-nums text-xs text-[var(--text-secondary)]">
              Week of {formatToolbarDate(mondayKey)}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                <th className="py-2.5 pr-3">Day</th>
                <th className="py-2.5 px-2">Breakfast</th>
                <th className="py-2.5 px-2">Lunch</th>
                <th className="py-2.5 px-2">Dinner</th>
                <th className="py-2.5 px-2">Snack</th>
                <th className="py-2.5 pl-2 text-right">Groceries</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {weekDays.map((dateKey) => {
                const row = mealPlans.find((m) => m.date === dateKey) ?? {
                  date: dateKey,
                  breakfast: "",
                  lunch: "",
                  dinner: "",
                  snack: "",
                };
                const isSelected = dateKey === planner.selectedDate;
                return (
                  <tr
                    key={dateKey}
                    className={`transition-colors hover:bg-white/[0.04] ${
                      isSelected ? "bg-[var(--accent-primary)]/10" : ""
                    }`}
                  >
                    <td className="whitespace-nowrap py-2.5 pr-3 font-medium text-[var(--text-primary)]">
                      {formatToolbarDate(dateKey)}
                    </td>
                    {(
                      ["breakfast", "lunch", "dinner", "snack"] as const
                    ).map((slot) => (
                      <td key={slot} className="px-2 py-2">
                        <input
                          type="text"
                          value={row[slot]}
                          onChange={(e) =>
                            planner.upsertMealPlanDay(dateKey, {
                              [slot]: e.target.value,
                            })
                          }
                          placeholder={`Add ${slot}...`}
                          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-soft)] focus:outline-none"
                        />
                      </td>
                    ))}
                    <td className="pl-2 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => pushMealsToGroceries([dateKey])}
                        title={`Send ${formatToolbarDate(dateKey)} ingredients to Groceries`}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-white/5 px-2 py-1 text-[10.5px] font-medium text-[var(--accent-soft)] hover:bg-white/10"
                      >
                        <Plus className="h-3 w-3" />
                        Push
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
