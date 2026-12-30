"use client";

import { useEffect, useState } from "react";
import { Trash2, X } from "lucide-react";
import { CurrencySymbol, Transaction } from "@/types/planner";

interface TransactionModalProps {
  open: boolean;
  transaction: Transaction | null;
  defaultDate: string;
  currencySymbol: CurrencySymbol;
  onClose: () => void;
  onSave: (data: Omit<Transaction, "id">) => void;
  onDelete?: (id: string) => void;
}

export function TransactionModal({
  open,
  transaction,
  defaultDate,
  currencySymbol,
  onClose,
  onSave,
  onDelete,
}: TransactionModalProps) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [type, setType] = useState<Transaction["type"]>("expense");
  const [category, setCategory] = useState("Food");
  const [amount, setAmount] = useState("");

  useEffect(() => {
    if (transaction) {
      setTitle(transaction.title);
      setDate(transaction.date);
      setType(transaction.type);
      setCategory(transaction.category);
      setAmount(String(transaction.amount));
    } else {
      setTitle("");
      setDate(defaultDate);
      setType("expense");
      setCategory("Food");
      setAmount("");
    }
  }, [transaction, defaultDate, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!title.trim() || !Number.isFinite(num) || num < 0) return;
    onSave({
      title: title.trim(),
      date,
      type,
      category: category.trim() || "General",
      amount: num,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="tx-modal-title"
            className="font-heading text-2xl text-[var(--text-primary)]"
          >
            {transaction ? "Edit transaction" : "Add transaction"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="tx-title"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Title
            </label>
            <input
              id="tx-title"
              type="text"
              autoFocus
              required
              placeholder="e.g. Lunch"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tx-date"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="tx-type"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Type
              </label>
              <select
                id="tx-type"
                value={type}
                onChange={(e) => setType(e.target.value as Transaction["type"])}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
                <option value="savings">Savings</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tx-category"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Category
              </label>
              <input
                id="tx-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="tx-amount"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Amount ({currencySymbol})
              </label>
              <input
                id="tx-amount"
                type="number"
                min={0}
                step="any"
                required
                placeholder="250"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="tabular-nums w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {transaction && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(transaction.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
