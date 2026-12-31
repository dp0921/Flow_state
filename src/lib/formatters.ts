/**
 * Format singular/plural item count labels (e.g., "0 items", "1 item", "2 items").
 */
export function formatItemCount(count: number): string {
  return `${count} ${count === 1 ? "item" : "items"}`;
}
