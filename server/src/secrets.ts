import { createHash, timingSafeEqual } from 'node:crypto'

/**
 * Compares two secrets without leaking their contents through timing.
 *
 * Both sides are hashed first so that differing lengths do not produce an
 * early exit, and the comparison itself is constant time.
 */
export function sameSecret(left: string, right: string): boolean {
  if (!left || !right) return false
  const a = createHash('sha256').update(left).digest()
  const b = createHash('sha256').update(right).digest()
  return timingSafeEqual(a, b)
}
