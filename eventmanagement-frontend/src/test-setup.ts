/**
 * Test-environment hardening.
 *
 * Recent Node.js versions define an experimental global `localStorage` that is
 * `undefined` unless `--localstorage-file` is passed, and it shadows jsdom's
 * implementation. Install a spec-compliant in-memory Storage when needed so
 * tests behave the same on every Node version.
 */
class MemoryStorage implements Storage {
  private readonly data = new Map<string, string>();
  get length(): number {
    return this.data.size;
  }
  clear(): void {
    this.data.clear();
  }
  getItem(key: string): string | null {
    return this.data.get(String(key)) ?? null;
  }
  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.data.delete(String(key));
  }
  setItem(key: string, value: string): void {
    this.data.set(String(key), String(value));
  }
}

for (const name of ['localStorage', 'sessionStorage'] as const) {
  const current = (globalThis as Record<string, unknown>)[name] as Storage | undefined;
  if (!current || typeof current.getItem !== 'function') {
    Object.defineProperty(globalThis, name, {
      configurable: true,
      writable: true,
      value: new MemoryStorage(),
    });
  }
}
