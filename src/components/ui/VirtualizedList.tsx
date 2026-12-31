"use client";

import { useState } from "react";

interface VirtualizedListProps<T> {
  items: T[];
  itemHeight?: number;
  maxHeight?: number;
  threshold?: number;
  className?: string;
  renderItem: (item: T, index: number) => React.ReactNode;
  getKey: (item: T, index: number) => string;
}

/**
 * Windowed list virtualization when record counts exceed `threshold` (100 items),
 * rendering normal semantic lists for small collections.
 */
export function VirtualizedList<T>({
  items,
  itemHeight = 64,
  maxHeight = 420,
  threshold = 100,
  className = "",
  renderItem,
  getKey,
}: VirtualizedListProps<T>) {
  const [scrollTop, setScrollTop] = useState(0);

  if (items.length <= threshold) {
    return (
      <ul className={className}>
        {items.map((item, idx) => (
          <li key={getKey(item, idx)}>{renderItem(item, idx)}</li>
        ))}
      </ul>
    );
  }

  const overscan = 5;
  const visibleCount = Math.ceil(maxHeight / itemHeight);
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const endIndex = Math.min(
    items.length,
    startIndex + visibleCount + overscan * 2
  );

  const totalHeight = items.length * itemHeight;
  const offsetY = startIndex * itemHeight;
  const slice = items.slice(startIndex, endIndex);

  return (
    <div
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      style={{ maxHeight }}
      className="overflow-y-auto pr-1"
    >
      <div style={{ height: totalHeight, position: "relative" }}>
        <ul
          className={className}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            transform: `translateY(${offsetY}px)`,
          }}
        >
          {slice.map((item, idx) => {
            const realIndex = startIndex + idx;
            return (
              <li
                key={getKey(item, realIndex)}
                style={{ minHeight: itemHeight }}
              >
                {renderItem(item, realIndex)}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
