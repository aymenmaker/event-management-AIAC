/**
 * Defensive access to `localStorage`.
 *
 * Storage can be unavailable (private browsing, disabled cookies, server-side or
 * test runtimes where the global exists but is not a working `Storage`). Callers
 * should never crash because persistence failed, so every operation degrades to
 * a no-op instead of throwing.
 */
function storage(): Storage | null {
  try {
    const candidate = globalThis.localStorage as Storage | undefined;
    return candidate && typeof candidate.getItem === 'function' ? candidate : null;
  } catch {
    return null;
  }
}

export const browserStorage = {
  get(key: string): string | null {
    try {
      return storage()?.getItem(key) ?? null;
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      storage()?.setItem(key, value);
    } catch {
      /* quota exceeded or storage disabled: persistence is best-effort */
    }
  },
  remove(key: string): void {
    try {
      storage()?.removeItem(key);
    } catch {
      /* storage disabled: nothing to remove */
    }
  },
};
