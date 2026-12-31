import { LanguageCode } from "@/config/app";
import { CurrencySymbol, Transaction } from "@/types/planner";

export interface MonthlyFinanceSummary {
  income: number;
  expense: number;
  savings: number;
  remainingBudget: number;
  budgetUtilizationPercent: number;
}

/**
 * Compute monthly totals for a YYYY-MM prefix (e.g. "2027-01").
 * Budget remaining = monthlyBudget - expense (income & savings are tracked separately).
 */
export function computeMonthlyFinanceSummary(
  transactions: Transaction[],
  monthPrefix: string,
  monthlyBudget: number
): MonthlyFinanceSummary {
  let income = 0;
  let expense = 0;
  let savings = 0;

  for (const tx of transactions) {
    if (!tx.date.startsWith(monthPrefix)) continue;
    if (tx.type === "income") income += tx.amount;
    else if (tx.type === "expense") expense += tx.amount;
    else if (tx.type === "savings") savings += tx.amount;
  }

  const remainingBudget = monthlyBudget - expense;
  const budgetUtilizationPercent =
    monthlyBudget > 0 ? Math.min(100, Math.round((expense / monthlyBudget) * 100)) : 0;

  return {
    income,
    expense,
    savings,
    remainingBudget,
    budgetUtilizationPercent,
  };
}

const LOCALE_FOR_CURRENCY: Record<LanguageCode, string> = {
  en: "en-US",
  hi: "hi-IN",
  es: "es-ES",
};

export function formatCurrency(
  amount: number,
  symbol: CurrencySymbol,
  lang: LanguageCode = "en"
): string {
  const locale =
    lang === "hi"
      ? "hi-IN"
      : symbol === "₹"
      ? "en-IN"
      : LOCALE_FOR_CURRENCY[lang] ?? "en-US";
  const formattedNumber = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
  }).format(amount);
  return `${symbol}${formattedNumber}`;
}

export interface CategoryShare<T = string> {
  category: T;
  amount: number;
  percentage: number;
}

/**
 * Largest-remainder (Hare-Niemeyer) percentage rounding so non-empty
 * category shares always sum to exactly 100%.
 */
export function computeCategoryPercentages<T>(
  items: Array<{ category: T; amount: number }>
): Array<CategoryShare<T>> {
  const sanitized = items.map((item) => ({
    ...item,
    amount: Math.max(0, Number.isFinite(item.amount) ? item.amount : 0),
  }));

  const total = sanitized.reduce((sum, item) => sum + item.amount, 0);
  if (total <= 0) {
    return sanitized.map((item) => ({ ...item, percentage: 0 }));
  }

  const quotas = sanitized.map((item, index) => {
    const exact = (item.amount / total) * 100;
    const floored = Math.floor(exact);
    return {
      ...item,
      index,
      floored,
      remainder: exact - floored,
    };
  });

  const remainderUnits = 100 - quotas.reduce((sum, q) => sum + q.floored, 0);

  const ranked = [...quotas].sort((a, b) => {
    if (b.remainder !== a.remainder) return b.remainder - a.remainder;
    if (b.amount !== a.amount) return b.amount - a.amount;
    return a.index - b.index;
  });

  const allocations = new Array<number>(quotas.length);
  for (const q of quotas) {
    allocations[q.index] = q.floored;
  }
  for (let i = 0; i < remainderUnits; i++) {
    allocations[ranked[i].index] += 1;
  }

  return sanitized.map((item, index) => ({
    category: item.category,
    amount: item.amount,
    percentage: allocations[index],
  }));
}
