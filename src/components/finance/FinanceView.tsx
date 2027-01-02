"use client";

import { useState } from "react";
import { format, subMonths } from "date-fns";
import { motion } from "motion/react";
import { Check, Download, Plus, Receipt, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { parseLocalDateKey } from "@/lib/date";
import {
  computeCategoryPercentages,
  computeMonthlyFinanceSummary,
  formatCurrency,
} from "@/lib/finance";
import { formatLocalizedMonthYear, formatLocalizedToolbarDate, getDictionary } from "@/lib/i18n";
import { SPATIAL_SPRING } from "@/lib/spatial/springs";
import { useActivePlanner } from "@/store/PlannerContext";
import { useUndoToast } from "@/store/UndoToastContext";
import { Transaction } from "@/types/planner";
import { TransactionModal } from "@/components/finance/TransactionModal";
import { GlassCard, OdometerNumber } from "@/components/ui/SpatialPrimitives";
import { VirtualizedList } from "@/components/ui/VirtualizedList";

export function FinanceView() {
  const planner = useActivePlanner();
  const { runWithUndo } = useUndoToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [billTitle, setBillTitle] = useState("");
  const [billAmount, setBillAmount] = useState("");
  const [billDay, setBillDay] = useState("5");

  const language = planner.settings.language ?? "en";
  const dict = getDictionary(language);
  const anchorDate = parseLocalDateKey(planner.selectedDate);
  const monthPrefix = planner.selectedDate.slice(0, 7);
  const prevMonthPrefix = format(subMonths(anchorDate, 1), "yyyy-MM");
  const prevMonthLabel = format(subMonths(anchorDate, 1), "MMM");
  const monthLabel = formatLocalizedMonthYear(planner.selectedDate, language);
  const baseSummary = computeMonthlyFinanceSummary(
    planner.transactions,
    monthPrefix,
    planner.settings.monthlyBudget
  );
  const prevSummary = computeMonthlyFinanceSummary(
    planner.transactions,
    prevMonthPrefix,
    planner.settings.monthlyBudget
  );

  const bills = planner.bills ?? [];
  const paidBills = bills.filter((b) => b.paidMonths.includes(monthPrefix));
  // Avoid double-counting bills that already auto-inserted a ledger transaction
  const legacyPaidBillsTotal = paidBills
    .filter(
      (b) =>
        !planner.transactions.some(
          (t) => t.id === `bill-tx-${b.id}-${monthPrefix}`
        )
    )
    .reduce((sum, b) => sum + b.amount, 0);

  const totalExpense = baseSummary.expense + legacyPaidBillsTotal;
  const remainingBudget = planner.settings.monthlyBudget - totalExpense;
  const utilizationPct =
    planner.settings.monthlyBudget > 0
      ? Math.min(
          100,
          Math.round((totalExpense / planner.settings.monthlyBudget) * 100)
        )
      : 0;

  const momDeltaPct =
    prevSummary.expense > 0
      ? Math.round(
          ((totalExpense - prevSummary.expense) / prevSummary.expense) * 100
        )
      : null;

  const monthTransactions = planner.transactions
    .filter((t) => t.date.startsWith(monthPrefix))
    .sort((a, b) => b.date.localeCompare(a.date));

  // Category spending bars ("Where it went")
  const catTotals = new Map<string, number>();
  for (const tx of monthTransactions) {
    if (tx.type !== "expense") continue;
    const key = tx.category || "Other";
    catTotals.set(key, (catTotals.get(key) ?? 0) + tx.amount);
  }
  if (legacyPaidBillsTotal > 0) {
    catTotals.set("Bills", (catTotals.get("Bills") ?? 0) + legacyPaidBillsTotal);
  }
  const categoryBreakdown = computeCategoryPercentages(
    Array.from(catTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([category, amount]) => ({ category, amount }))
  );

  const sym = planner.settings.currencySymbol;
  const overBudget = remainingBudget < 0;

  const handleExportCsv = () => {
    const header = ["Date", "Title", "Type", "Category", "Amount"];
    const escapeCell = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;
    const rows = monthTransactions.map((tx) =>
      [tx.date, tx.title, tx.type, tx.category, tx.amount]
        .map(escapeCell)
        .join(",")
    );
    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `flow-state-finance-${monthPrefix}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddBill = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = billTitle.trim();
    const amt = Number(billAmount);
    if (!trimmed || !Number.isFinite(amt) || amt <= 0) return;
    planner.addBill({
      title: trimmed,
      amount: amt,
      dueDay: Math.max(1, Math.min(31, Number(billDay) || 1)),
    });
    setBillTitle("");
    setBillAmount("");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 md:p-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Monthly Summary & 3D Budget Ring */}
        <GlassCard className="p-4 md:p-5 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-heading text-2xl text-[var(--text-primary)]">
              {monthLabel}
            </h2>
            {/* 3D Translucent Budget Ring */}
            <svg width="56" height="56" viewBox="0 0 56 56" aria-label={`Budget utilization ${utilizationPct}%`}>
              <defs>
                <linearGradient id="budget-ring-grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={overBudget ? "#fb7185" : "#34d399"} />
                  <stop offset="100%" stopColor={overBudget ? "#e11d48" : "#38bdf8"} />
                </linearGradient>
              </defs>
              <circle
                cx="28"
                cy="28"
                r="22"
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="5"
              />
              <motion.circle
                cx="28"
                cy="28"
                r="22"
                fill="none"
                stroke="url(#budget-ring-grad)"
                strokeWidth="5"
                strokeLinecap="round"
                transform="rotate(-90 28 28)"
                strokeDasharray={2 * Math.PI * 22}
                initial={false}
                animate={{
                  strokeDashoffset: 2 * Math.PI * 22 * (1 - utilizationPct / 100),
                }}
                transition={SPATIAL_SPRING}
              />
              <text
                x="28"
                y="32"
                textAnchor="middle"
                fill="currentColor"
                fontSize="11"
                fontWeight="700"
                className="tabular-nums text-[var(--text-primary)]"
              >
                {utilizationPct}%
              </text>
            </svg>
          </div>

          <dl className="mt-4 divide-y divide-[var(--border-subtle)] text-sm">
            <div className="flex items-center justify-between py-3">
              <dt className="text-[var(--text-secondary)]">
                {dict.finance.income}
              </dt>
              <dd className="font-semibold text-[var(--text-primary)]">
                <OdometerNumber value={formatCurrency(baseSummary.income, sym, language)} />
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-[var(--text-secondary)]">
                {dict.finance.expense}
                {paidBills.length > 0 ? " (incl. bills)" : ""}
              </dt>
              <dd className="flex items-center gap-2">
                {momDeltaPct !== null && (
                  <span
                    className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                      momDeltaPct > 0
                        ? "bg-rose-500/15 text-rose-300"
                        : "bg-emerald-500/15 text-emerald-300"
                    }`}
                    title={`Month-over-month spend change vs ${prevMonthLabel}`}
                  >
                    {momDeltaPct > 0 ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    {momDeltaPct > 0 ? `+${momDeltaPct}%` : `${momDeltaPct}%`} vs{" "}
                    {prevMonthLabel}
                  </span>
                )}
                <span className="font-semibold text-[var(--text-primary)]">
                  <OdometerNumber value={formatCurrency(totalExpense, sym, language)} />
                </span>
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-[var(--text-secondary)]">
                {dict.finance.savings}
              </dt>
              <dd className="font-semibold text-[var(--text-primary)]">
                <OdometerNumber value={formatCurrency(baseSummary.savings, sym, language)} />
              </dd>
            </div>
          </dl>

          <div className="mt-5">
            <label
              htmlFor="monthly-budget-input"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              {dict.finance.monthlyBudget} ({sym})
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

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10 shadow-[inset_0_1px_3px_rgba(0,0,0,0.4)]">
              <motion.div
                className={`h-full rounded-full ${
                  overBudget
                    ? "bg-gradient-to-r from-rose-500 to-amber-400"
                    : "bg-gradient-to-r from-emerald-500 to-cyan-300"
                }`}
                initial={false}
                animate={{ width: `${utilizationPct}%` }}
                transition={SPATIAL_SPRING}
              />
            </div>

            <p
              className={`tabular-nums mt-2.5 text-sm font-medium ${
                overBudget ? "text-rose-300" : "text-[var(--text-primary)]"
              }`}
            >
              {formatCurrency(Math.abs(remainingBudget), sym, language)}{" "}
              {overBudget ? dict.finance.overBudget : dict.finance.remaining}
            </p>
          </div>
        </GlassCard>

        {/* Right: Transactions */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-heading text-2xl text-[var(--text-primary)]">
              {dict.finance.transactions}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10"
              >
                <Download className="h-3.5 w-3.5" />
                {dict.finance.exportCsv}
              </button>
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
          </div>

          {monthTransactions.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--text-muted)]">
              {dict.finance.noTransactionsYet} {monthLabel}.
            </p>
          ) : (
            <VirtualizedList
              items={monthTransactions}
              itemHeight={66}
              maxHeight={420}
              threshold={100}
              className="divide-y divide-[var(--border-subtle)]"
              getKey={(tx) => tx.id}
              renderItem={(tx) => (
                <div className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {tx.title}
                    </p>
                    <p className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
                      {formatLocalizedToolbarDate(tx.date, language)} ·{" "}
                      <span className="capitalize">{tx.type}</span> ·{" "}
                      {tx.category} · {formatCurrency(tx.amount, sym, language)}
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
                </div>
              )}
            />
          )}
        </section>
      </div>

      {/* Bottom Row: Where it went (Category Bars) + Recurring Bills Checklist */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-6">
          <h3 className="font-heading text-xl text-[var(--text-primary)]">
            {dict.finance.whereItWent}
          </h3>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Category breakdown across expenses and paid bills for {monthLabel}.
          </p>

          {categoryBreakdown.length === 0 ? (
            <p className="py-6 text-xs text-[var(--text-muted)]">
              {dict.finance.noExpensesYet}
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {categoryBreakdown.map((row) => (
                <li key={row.category}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-primary)]">
                      {row.category}
                    </span>
                    <span className="tabular-nums text-[var(--text-secondary)]">
                      {formatCurrency(row.amount, sym, language)} ·{" "}
                      {row.percentage}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                      style={{ width: `${row.percentage}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-[var(--accent-soft)]" />
              <h3 className="font-heading text-xl text-[var(--text-primary)]">
                {dict.finance.recurringBills}
              </h3>
            </div>
            <span className="tabular-nums text-xs text-[var(--text-muted)]">
              {paidBills.length} / {bills.length} paid
            </span>
          </div>

          <ul className="space-y-2">
            {bills.map((bill) => {
              const isPaid = bill.paidMonths.includes(monthPrefix);
              return (
                <li
                  key={bill.id}
                  className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => planner.toggleBillForMonth(bill.id, monthPrefix)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        isPaid
                          ? "border-[var(--status-success)] bg-[var(--status-success)] text-white"
                          : "border-[var(--border-strong)]"
                      }`}
                    >
                      {isPaid && <Check className="h-2.5 w-2.5" />}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`truncate font-medium ${
                          isPaid
                            ? "text-[var(--text-muted)] line-through"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
                        {bill.title}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Due day {bill.dueDay} · {isPaid ? "Paid ✓" : "Unpaid"}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                      {formatCurrency(bill.amount, sym)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        runWithUndo(`Removed bill "${bill.title}"`, () =>
                          planner.deleteBill(bill.id)
                        )
                      }
                      aria-label={`Delete bill ${bill.title}`}
                      className="rounded-md p-1 text-[var(--text-muted)] opacity-50 hover:bg-rose-500/15 hover:text-rose-300 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <form
            onSubmit={handleAddBill}
            className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3"
          >
            <input
              type="text"
              value={billTitle}
              onChange={(e) => setBillTitle(e.target.value)}
              placeholder="+ Bill name..."
              className="min-w-[130px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            <input
              type="number"
              min={1}
              value={billAmount}
              onChange={(e) => setBillAmount(e.target.value)}
              placeholder="Amount"
              className="tabular-nums w-24 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            />
            <input
              type="number"
              min={1}
              max={31}
              value={billDay}
              onChange={(e) => setBillDay(e.target.value)}
              aria-label="Due day of month"
              className="tabular-nums w-16 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>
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
        onDelete={(id) =>
          runWithUndo("Deleted transaction", () => planner.deleteTransaction(id))
        }
      />
    </div>
  );
}
