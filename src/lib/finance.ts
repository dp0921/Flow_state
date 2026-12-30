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

export function formatCurrency(amount: number, symbol: CurrencySymbol): string {
  const locale = symbol === "₹" ? "en-IN" : "en-US";
  return `${symbol}${amount.toLocaleString(locale)}`;
}
