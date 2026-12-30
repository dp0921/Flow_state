"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Plus } from "lucide-react";
import { formatToolbarDate, parseLocalDateKey } from "@/lib/date";
import { computeMonthlyFinanceSummary, formatCurrency } from "@/lib/finance";
import { useActivePlanner } from "@/store/PlannerContext";
import { Transaction } from "@/types/planner";
import { TransactionModal } from "@/components/finance/TransactionModal";

export function FinanceView() {
  const planner = useActivePlanner();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const monthPrefix = planner.selectedDate.slice(0, 7);
  const monthLabel = format(parseLocalDateKey(planner.selectedDate), "MMMM yyyy");
  const summary = computeMonthlyFinanceSummary(
    planner.transactions,
    monthPrefix,
    planner.settings.monthlyBudget
  );

  const monthTransactions = planner.transactions
    .filter((t) => t.date.startsWith(monthPrefix))
    .sort((a, b) => b.date.localeCompare(a.date));

  const sym = planner.settings.currencySymbol;
  const overBudget = summary.remainingBudget < 0;

  return (
    <div className="mx-auto max-w-6xl p-4 md:p-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Monthly Summary */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-5">
          <h2 className="font-heading text-2xl text-[var(--text-primary)]">
            {monthLabel}
          </h2>

          <dl className="mt-4 divide-y divide-[var(--border-subtle)] text-sm">
            <div className="flex items-center justify-between py-3">
              <dt className="text-[var(--text-secondary)]">Income</dt>
              <dd className="tabular-nums font-semibold text-[var(--text-primary)]">
                {formatCurrency(summary.income, sym)}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-[var(--text-secondary)]">Expense</dt>
              <dd className="tabular-nums font-semibold text-[var(--text-primary)]">
                {formatCurrency(summary.expense, sym)}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-[var(--text-secondary)]">Savings</dt>
              <dd className="tabular-nums font-semibold text-[var(--text-primary)]">
                {formatCurrency(summary.savings, sym)}
              </dd>
            </div>
          </dl>

          <div className="mt-5">
            <label
              htmlFor="monthly-budget-input"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Monthly expense budget ({sym})
            </label>
            <input
              id="monthly-budget-input"
              type="number"
              min={0}
              value={planner.settings.monthlyBudget}
              onChange={(e) =>
                planner.updateSettings({
                  monthlyBudget: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="tabular-nums w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  overBudget ? "bg-rose-400" : "bg-emerald-400"
                }`}
                style={{ width: `${summary.budgetUtilizationPercent}%` }}
              />
            </div>

            <p
              className={`tabular-nums mt-2.5 text-sm font-medium ${
                overBudget ? "text-rose-300" : "text-[var(--text-primary)]"
              }`}
            >
              {formatCurrency(Math.abs(summary.remainingBudget), sym)}{" "}
              {overBudget ? "over budget" : "remaining"}
            </p>
          </div>
        </section>

        {/* Right: Transactions */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-2xl text-[var(--text-primary)]">
              Transactions
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingTx(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>

          {monthTransactions.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--text-muted)]">
              No transactions for {monthLabel}.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {monthTransactions.map((tx) => (
                <li
                  key={tx.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-1"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {tx.title}
                    </p>
                    <p className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
                      {formatToolbarDate(tx.date)} ·{" "}
                      <span className="capitalize">{tx.type}</span> ·{" "}
                      {tx.category} · {formatCurrency(tx.amount, sym)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTx(tx);
                      setModalOpen(true);
                    }}
                    className="shrink-0 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10"
                  >
                    Edit
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <TransactionModal
        open={modalOpen}
        transaction={editingTx}
        defaultDate={planner.selectedDate}
        currencySymbol={sym}
        onClose={() => setModalOpen(false)}
        onSave={(data) => {
          if (editingTx) {
            planner.updateTransaction(editingTx.id, data);
          } else {
            planner.addTransaction(data);
          }
        }}
        onDelete={(id) => planner.deleteTransaction(id)}
      />
    </div>
  );
}
