import { ensureDbReady, eq, externalCache, sql } from "@anchorpass/db";

interface MemoryEntry<T> {
  data: T;
  sourceLabel: string;
  fetchedAtMs: number;
  expiresAtMs: number;
}

const l1Cache = new Map<string, MemoryEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();
const circuitFailures = new Map<string, { count: number; openUntilMs: number }>();

const L1_MAX_ENTRIES = 600;

function trimL1IfNeeded() {
  if (l1Cache.size <= L1_MAX_ENTRIES) return;
  const oldestKey = l1Cache.keys().next().value;
  if (oldestKey) l1Cache.delete(oldestKey);
}

export function clearDurableL1ForTests() {
  l1Cache.clear();
  inflight.clear();
  circuitFailures.clear();
}

export function isCircuitOpen(provider: string): boolean {
  const st = circuitFailures.get(provider);
  if (!st) return false;
  if (Date.now() >= st.openUntilMs) {
    circuitFailures.delete(provider);
    return false;
  }
  return st.count >= 3;
}

export function recordProviderSuccess(provider: string) {
  circuitFailures.delete(provider);
}

export function recordProviderFailure(provider: string, cooldownMs = 3 * 60 * 1000) {
  const prev = circuitFailures.get(provider);
  const count = (prev?.count ?? 0) + 1;
  circuitFailures.set(provider, {
    count,
    openUntilMs: count >= 3 ? Date.now() + cooldownMs : 0,
  });
}

/**
 * Two-tier durable SWR cache:
 * - L1: In-memory Map with singleflight deduplication (0ms hit)
 * - L2: PostgreSQL `external_cache` table (survives restarts, serves stale gracefully if upstream fails)
 */
export async function getOrFetchDurable<T>(opts: {
  key: string;
  namespace: string;
  ttlMs: number;
  sourceLabel: string;
  fetcher: () => Promise<{ data: T; sourceLabel?: string } | null>;
}): Promise<T | null> {
  const now = Date.now();
  const l1Hit = l1Cache.get(opts.key) as MemoryEntry<T> | undefined;
  if (l1Hit && now < l1Hit.expiresAtMs) {
    return l1Hit.data;
  }

  // Deduplicate concurrent cold fetches for the same cache key
  const existing = inflight.get(opts.key) as Promise<T | null> | undefined;
  if (existing) return existing;

  const task = (async (): Promise<T | null> => {
    let staleBackup: T | null = l1Hit?.data ?? null;

    // 1. Check L2 PostgreSQL durable cache
    try {
      const db = await ensureDbReady();
      if (db) {
        const row = await db.query.externalCache.findFirst({
          where: eq(externalCache.cacheKey, opts.key),
        });
        if (row) {
          const payload = row.payloadJson as T;
          const expMs = row.expiresAt.getTime();
          if (now < expMs) {
            trimL1IfNeeded();
            l1Cache.set(opts.key, {
              data: payload,
              sourceLabel: row.sourceLabel,
              fetchedAtMs: row.fetchedAt.getTime(),
              expiresAtMs: expMs,
            });
            return payload;
          }
          staleBackup = payload;
        }
      }
    } catch {
      // Proceed to live fetch when DB unavailable
    }

    // 2. Live upstream fetch
    try {
      const fetched = await opts.fetcher();
      if (fetched && fetched.data !== null && fetched.data !== undefined) {
        const label = fetched.sourceLabel || opts.sourceLabel;
        const fetchedAt = new Date();
        const expiresAt = new Date(Date.now() + opts.ttlMs);
        trimL1IfNeeded();
        l1Cache.set(opts.key, {
          data: fetched.data,
          sourceLabel: label,
          fetchedAtMs: fetchedAt.getTime(),
          expiresAtMs: expiresAt.getTime(),
        });

        // Fire-and-forget L2 write (non-blocking)
        ensureDbReady()
          .then((db) => {
            if (!db) return;
            return db
              .insert(externalCache)
              .values({
                cacheKey: opts.key,
                namespace: opts.namespace.slice(0, 32),
                sourceLabel: label.slice(0, 96),
                payloadJson: fetched.data as Record<string, unknown>,
                fetchedAt,
                expiresAt,
              })
              .onConflictDoUpdate({
                target: externalCache.cacheKey,
                set: {
                  sourceLabel: label.slice(0, 96),
                  payloadJson: fetched.data as Record<string, unknown>,
                  fetchedAt,
                  expiresAt,
                },
              });
          })
          .catch(() => {});

        return fetched.data;
      }
    } catch {
      // Fall through to stale backup
    }

    // 3. Stale-on-error resilience: return last known good data from L1/L2 rather than failing hard
    return staleBackup;
  })().finally(() => {
    inflight.delete(opts.key);
  });

  inflight.set(opts.key, task);
  return task;
}

export async function getDurableCacheStats(): Promise<{
  l1Entries: number;
  l2Entries: number;
  l2Namespaces: Array<{ namespace: string; count: number }>;
  openCircuits: string[];
}> {
  const openCircuits = Array.from(circuitFailures.entries())
    .filter(([, v]) => v.count >= 3 && Date.now() < v.openUntilMs)
    .map(([k]) => k);

  try {
    const db = await ensureDbReady();
    if (db) {
      const rows = await db
        .select({
          namespace: externalCache.namespace,
          count: sql<number>`count(*)::int`,
        })
        .from(externalCache)
        .groupBy(externalCache.namespace);
      const l2Entries = rows.reduce((sum, r) => sum + Number(r.count || 0), 0);
      return {
        l1Entries: l1Cache.size,
        l2Entries,
        l2Namespaces: rows.map((r) => ({ namespace: r.namespace, count: Number(r.count || 0) })),
        openCircuits,
      };
    }
  } catch {
    // Graceful fallback when DB offline
  }

  return { l1Entries: l1Cache.size, l2Entries: 0, l2Namespaces: [], openCircuits };
}
