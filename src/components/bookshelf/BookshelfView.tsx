"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useActivePlanner } from "@/store/PlannerContext";
import { Book } from "@/types/planner";
import { BookModal } from "@/components/bookshelf/BookModal";

export function BookshelfView() {
  const planner = useActivePlanner();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);

  return (
    <div className="mx-auto max-w-6xl p-4 md:p-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Visual wooden Reading shelf */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-2xl text-[var(--text-primary)]">
              Reading shelf
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingBook(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-white/[0.03] px-4 pt-8 pb-4">
            <div className="flex min-h-[230px] items-end justify-center gap-3 overflow-x-auto pb-1">
              {planner.books.map((book) => (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => {
                    setEditingBook(book);
                    setModalOpen(true);
                  }}
                  title={`${book.title} — ${book.progressPercent}%`}
                  className="group relative flex w-14 shrink-0 flex-col items-center justify-between rounded-t-md border border-white/15 py-2.5 shadow-md transition-transform hover:-translate-y-1 sm:w-16"
                  style={{
                    height: book.heightPx,
                    backgroundColor: book.spineColor,
                  }}
                >
                  <span className="h-0.5 w-4/5 bg-amber-200/45" />
                  <span
                    className="px-1 text-center text-xs font-semibold tracking-wide text-white"
                    style={{
                      writingMode: "vertical-rl",
                      transform: "rotate(180deg)",
                    }}
                  >
                    {book.title}
                  </span>
                  <span className="h-0.5 w-4/5 bg-amber-200/45" />
                </button>
              ))}
            </div>

            {/* Wooden shelf plank */}
            <div className="h-3 w-full rounded-md bg-gradient-to-b from-amber-600/80 to-amber-800/90 shadow-md" />
          </div>

          <p className="mt-3 text-xs text-[var(--text-muted)]">
            Tap any book spine to set its reading progress.
          </p>
        </section>

        {/* Right: Reading list */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-heading text-2xl text-[var(--text-primary)]">
              Reading list
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingBook(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>

          <ul className="divide-y divide-[var(--border-subtle)]">
            {planner.books.map((book) => (
              <li key={book.id} className="py-3.5 first:pt-1">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      {book.title}
                    </h3>
                    <p className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
                      {book.progressPercent}% read
                      {book.progressPercent === 100 ? " · Finished" : ""}
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                        style={{ width: `${book.progressPercent}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBook(book);
                      setModalOpen(true);
                    }}
                    className="shrink-0 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10"
                  >
                    Edit
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <BookModal
        open={modalOpen}
        book={editingBook}
        onClose={() => setModalOpen(false)}
        onSave={(data) => {
          if (editingBook) {
            planner.updateBookProgress(
              editingBook.id,
              data.progressPercent,
              data.title
            );
          } else {
            planner.addBook({
              title: data.title,
              spineColor: data.spineColor,
              heightPx: 190 + ((planner.books.length * 14) % 36),
              progressPercent: data.progressPercent,
            });
          }
        }}
        onDelete={(id) => planner.deleteBook(id)}
      />
    </div>
  );
}
