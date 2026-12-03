// Server-side in-memory rate limiting, permitted short-TTL caching, and resilient fetch utilities.
// Kept strictly server-side to protect API quotas and control Google Maps / TollGuru costs.

interface RateBucket {
  count: number;
  resetAt: number;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

declare global {
  var __royal12RateBuckets: Map<string, RateBucket> | undefined;
  var __royal12ApiCache: Map<string, CacheEntry<unknown>> | undefined;
  var __royal12UsageCounters: Record<string, { count: number; errors: number; cacheHits: number; lastAt: string }> | undefined;
}

function getRateBuckets(): Map<string, RateBucket> {
  if (!globalThis.__royal12RateBuckets) {
    globalThis.__royal12RateBuckets = new Map();
  }
  return globalThis.__royal12RateBuckets;
}

function getApiCache(): Map<string, CacheEntry<unknown>> {
  if (!globalThis.__royal12ApiCache) {
    globalThis.__royal12ApiCache = new Map();
  }
  return globalThis.__royal12ApiCache;
}

export function recordApiUsage(
  service: string,
  outcome: "ok" | "error" | "cache_hit"
): void {
  if (!globalThis.__royal12UsageCounters) {
    globalThis.__royal12UsageCounters = {};
  }
  const current = globalThis.__royal12UsageCounters[service] || {
    count: 0,
    errors: 0,
    cacheHits: 0,
    lastAt: new Date().toISOString(),
  };
  if (outcome === "cache_hit") {
    current.cacheHits += 1;
  } else {
    current.count += 1;
    if (outcome === "error") current.errors += 1;
  }
  current.lastAt = new Date().toISOString();
  globalThis.__royal12UsageCounters[service] = current;
}

export function getApiUsageStats(): Record<
  string,
  { count: number; errors: number; cacheHits: number; lastAt: string }
> {
  return { ...(globalThis.__royal12UsageCounters || {}) };
}

export function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

export function checkRateLimit(
  namespace: string,
  identifier: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const buckets = getRateBuckets();
  const key = `${namespace}:${identifier}`;
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    // Periodic lightweight cleanup when map grows
    if (buckets.size > 1500) {
      for (const [k, b] of buckets.entries()) {
        if (b.resetAt <= now) buckets.delete(k);
      }
    }
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1, retryAfterSec: 0 };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSec: 0,
  };
}

export function getCachedValue<T>(key: string): T | null {
  const cache = getApiCache();
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return entry.value as T;
}

export function setCachedValue<T>(key: string, value: T, ttlMs: number): void {
  const cache = getApiCache();
  const now = Date.now();
  if (cache.size > 500) {
    for (const [k, v] of cache.entries()) {
      if (v.expiresAt <= now) cache.delete(k);
    }
  }
  cache.set(key, { value, expiresAt: now + ttlMs });
}

export async function fetchWithTimeoutAndRetry(
  url: string,
  init: RequestInit,
  options: { timeoutMs?: number; retries?: number; retryDelayMs?: number } = {}
): Promise<Response> {
  const timeoutMs = options.timeoutMs ?? 9000;
  const retries = options.retries ?? 1;
  const retryDelayMs = options.retryDelayMs ?? 350;

  let lastError: unknown = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });
      clearTimeout(timer);

      // Retry only on transient gateway/rate-limit errors
      if (
        attempt < retries &&
        (response.status === 429 || response.status === 502 || response.status === 503 || response.status === 504)
      ) {
        await new Promise((r) => setTimeout(r, retryDelayMs * (attempt + 1)));
        continue;
      }
      return response;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, retryDelayMs * (attempt + 1)));
        continue;
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Upstream API request timed out or failed");
}
