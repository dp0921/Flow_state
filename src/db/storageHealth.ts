export interface StorageHealthReport {
  persisted: boolean;
  usageMB: number;
  quotaMB: number;
  percentUsed: number;
}

/**
 * Request persistent IndexedDB storage and measure browser quota usage.
 */
export async function checkStorageHealth(): Promise<StorageHealthReport> {
  if (typeof navigator === "undefined") {
    return { persisted: false, usageMB: 0, quotaMB: 0, percentUsed: 0 };
  }

  let persisted = false;
  try {
    persisted = (await navigator.storage?.persisted?.()) ?? false;
    if (!persisted && navigator.storage?.persist) {
      persisted = await navigator.storage.persist();
    }
  } catch {
    persisted = false;
  }

  try {
    const estimate = await navigator.storage?.estimate?.();
    const usage = estimate?.usage ?? 0;
    const quota = estimate?.quota ?? 0;
    const usageMB = Number((usage / (1024 * 1024)).toFixed(2));
    const quotaMB = Number((quota / (1024 * 1024)).toFixed(0));
    const percentUsed =
      quota > 0 ? Math.min(100, Number(((usage / quota) * 100).toFixed(2))) : 0;
    return { persisted, usageMB, quotaMB, percentUsed };
  } catch {
    return { persisted, usageMB: 0, quotaMB: 0, percentUsed: 0 };
  }
}
