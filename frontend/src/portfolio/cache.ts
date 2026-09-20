/** How long cached data counts as fresh. Daily closes change at most once per trading day. */
export const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/** The part of the Web Storage API the cache uses, so tests can supply a fake. */
export type CacheStorage = Pick<Storage, "getItem" | "setItem">;

/** Tells whether a value parsed from storage or from the backend has the shape T. */
export type Validator<T> = (value: unknown) => value is T;

/** Where one piece of data is cached, and how to recognize it. */
export interface CacheSlot<T> {
  /** The localStorage key the data is saved under. */
  key: string;
  isValid: Validator<T>;
  /**
   * What the data was computed for, such as the holdings behind a portfolio line or the start date behind
   * a profit and loss. Data saved for a different fingerprint is ignored. "" when it depends on nothing.
   */
  fingerprint?: string;
}

export interface CacheEntry<T> {
  savedAt: number;
  data: T;
  fingerprint: string;
}

/** Returns the browser's localStorage, or null when it is missing or blocked (private mode, site data off). */
export function browserStorage(): CacheStorage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Returns the data saved in a slot, or null if nothing usable is stored: missing, corrupt, the wrong
 * shape, or saved for a different fingerprint.
 *
 * @param storage Where the cache lives.
 * @param slot The key, shape and fingerprint to read.
 */
export function readCache<T>(storage: CacheStorage, slot: CacheSlot<T>): CacheEntry<T> | null {
  try {
    const raw = storage.getItem(slot.key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const { savedAt, fingerprint = "" } = parsed as Record<string, unknown>;
    // Entries saved when the cache only held graph points kept them under `history`, not `data`.
    const data = "data" in parsed ? parsed.data : (parsed as Record<string, unknown>).history;
    if (typeof savedAt !== "number" || !Number.isFinite(savedAt) || !slot.isValid(data)) return null;
    if (fingerprint !== (slot.fingerprint ?? "")) return null;
    return { savedAt, data, fingerprint };
  } catch {
    return null;
  }
}

/**
 * Saves data in a slot with the time it was saved. Skips data of the wrong shape and never throws
 * (storage may be full).
 *
 * @param storage Where the cache lives.
 * @param slot The key, shape and fingerprint to save under.
 * @param data The data to save.
 * @param now The current time in milliseconds.
 */
export function writeCache<T>(storage: CacheStorage, slot: CacheSlot<T>, data: T, now: number): void {
  if (!slot.isValid(data)) return;
  try {
    const entry: CacheEntry<T> = { savedAt: now, data, fingerprint: slot.fingerprint ?? "" };
    storage.setItem(slot.key, JSON.stringify(entry));
  } catch {
    // Storage is full or blocked; the next visit will simply fetch again.
  }
}

/** Returns whether an entry is younger than the TTL. An entry saved in the future (clock change) is not fresh. */
export function isFresh(entry: { savedAt: number }, now: number, ttlMs: number = CACHE_TTL_MS): boolean {
  const age = now - entry.savedAt;
  return age >= 0 && age < ttlMs;
}
