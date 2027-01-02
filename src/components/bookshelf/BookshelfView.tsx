"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Plus } from "lucide-react";
import { SPATIAL_SPRING } from "@/lib/spatial/springs";
import { useActivePlanner } from "@/store/PlannerContext";
import { Book } from "@/types/planner";
import { BookModal } from "@/components/bookshelf/BookModal";

export function BookshelfView() {
  const planner = useActivePlanner();
  const prefersReduced = useReducedMotion();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);

  return (
    <div className="mx-auto max-w-6xl p-4 md:p-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: True 3D perspective wooden shelf with thick textured book spines */}
        <section className="obsidian-glass rounded-2xl p-4 md:p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-heading text-2xl text-[var(--text-primary)]">
                Reading shelf
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Hover to pull a volume forward · tap to move its ribbon bookmark.
              </p>
            </div>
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

          <div
            className="rounded-2xl border border-white/10 bg-gradient-to-b from-black/25 via-black/15 to-amber-950/20 px-4 pt-10 pb-5 shadow-[inset_0_16px_32px_rgba(0,0,0,0.4)]"
            style={{ perspective: 900 }}
          >
            <div
              className="flex min-h-[245px] items-end justify-center gap-4 overflow-x-auto px-3 pb-1"
              style={{ transformStyle: "preserve-3d" }}
            >
              {planner.books.map((book) => (
                <motion.button
                  key={book.id}
                  type="button"
                  whileHover={
                    prefersReduced
                      ? undefined
                      : {
                          z: 36,
                          y: -14,
                          rotateY: -25,
                          scale: 1.04,
                        }
                  }
                  whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                  transition={SPATIAL_SPRING}
                  onClick={() => {
                    setEditingBook(book);
                    setModalOpen(true);
                  }}
                  title={`${book.title} — ${book.progressPercent}% read`}
                  className="group relative flex w-14 shrink-0 cursor-pointer flex-col items-center justify-between rounded-t-sm border border-white/18 py-2.5 sm:w-16"
                  style={{
                    height: book.heightPx,
                    background: `linear-gradient(90deg, rgba(255,255,255,0.16) 0%, ${book.spineColor} 18%, ${book.spineColor} 80%, rgba(0,0,0,0.45) 100%)`,
                    transformStyle: "preserve-3d",
                    boxShadow:
                      "6px 12px 24px -6px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.28)",
                  }}
                >
                  {/* 3D Side Page Block */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0.5 -right-[14px] bottom-0 w-[14px] origin-left rounded-tr-[2px]"
                    style={{
                      transform: "rotateY(90deg)",
                      background:
                        "repeating-linear-gradient(90deg, #ede5d8 0px, #ede5d8 1.5px, #cbbda8 2px, #ede5d8 3px)",
                    }}
                  />
                  {/* Ribbon bookmark indicator */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1 right-2 h-4 w-1.5 rounded-b-xs bg-amber-300 shadow-[0_2px_6px_rgba(251,191,36,0.5)]"
                    style={{ opacity: book.progressPercent > 0 ? 0.9 : 0.25 }}
                  />
                  <span className="h-0.5 w-4/5 bg-amber-200/55" />
                  <span
                    className="px-1 text-center text-xs font-semibold tracking-wide text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
                    style={{
                      writingMode: "vertical-rl",
                      transform: "rotate(180deg)",
                    }}
                  >
                    {book.title}
                  </span>
                  <span className="tabular-nums text-[9px] font-semibold text-amber-100/80">
                    {book.progressPercent}%
                  </span>
                </motion.button>
              ))}
            </div>

            {/* 3D Wooden shelf plank */}
            <div className="relative h-4 w-full rounded-sm bg-gradient-to-b from-amber-600/85 via-amber-800/95 to-amber-950 shadow-[0_12px_24px_-4px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(253,230,138,0.45)]" />
          </div>
        </section>

        {/* Right: Reading list */}
        <section className="obsidian-glass rounded-2xl p-4 md:p-5 lg:col-span-6">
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
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300"
                        initial={false}
                        animate={{ width: `${book.progressPercent}%` }}
                        transition={SPATIAL_SPRING}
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
