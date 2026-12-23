interface Bucket {
  failures: number
  blockedUntil: number
  updatedAt: number
}

export interface LimitStatus {
  blocked: boolean
  retryAfterMs: number
}

/**
 * In-memory failure counter with exponential backoff.
 *
 * Every failed attempt increments the bucket. Once the threshold is reached
 * the key is blocked for `baseMs`, doubling on each further failure up to
 * `maxMs`. Successful attempts clear the bucket.
 */
export class RateLimiter {
  private readonly buckets = new Map<string, Bucket>()
  private readonly threshold: number
  private readonly baseMs: number
  private readonly maxMs: number

  constructor(threshold: number, baseMs: number, maxMs: number) {
    this.threshold = threshold
    this.baseMs = baseMs
    this.maxMs = maxMs
  }

  status(key: string, now = Date.now()): LimitStatus {
    const bucket = this.buckets.get(key)
    if (!bucket) return { blocked: false, retryAfterMs: 0 }
    if (bucket.blockedUntil > now) {
      return { blocked: true, retryAfterMs: bucket.blockedUntil - now }
    }
    return { blocked: false, retryAfterMs: 0 }
  }

  fail(key: string, now = Date.now()): void {
    const bucket = this.buckets.get(key) ?? { failures: 0, blockedUntil: 0, updatedAt: now }
    bucket.failures += 1
    bucket.updatedAt = now
    if (bucket.failures >= this.threshold) {
      const over = bucket.failures - this.threshold
      const wait = Math.min(this.baseMs * 2 ** over, this.maxMs)
      bucket.blockedUntil = now + wait
    }
    this.buckets.set(key, bucket)
  }

  succeed(key: string): void {
    this.buckets.delete(key)
  }

  /** Drops buckets that have not been touched for a while. */
  sweep(now = Date.now()): void {
    const maxAge = Math.max(this.maxMs * 2, 3_600_000)
    for (const [key, bucket] of this.buckets) {
      if (now - bucket.updatedAt > maxAge) this.buckets.delete(key)
    }
  }

  get size(): number {
    return this.buckets.size
  }
}
