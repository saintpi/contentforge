import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const ALGO = 'scrypt'
const VERSION = '1'
const N = 16384
const R = 8
const P = 1
const KEY_LEN = 64
const SALT_LEN = 16
const MAXMEM = 64 * 1024 * 1024

/** Minimum length enforced for every password the app accepts. */
export const MIN_PASSWORD_LENGTH = 8

export interface ScryptParams {
  n: number
  r: number
  p: number
}

function derive(password: string, salt: Buffer, params: ScryptParams): Promise<Buffer> {
  return new Promise((resolvePromise, rejectPromise) => {
    scrypt(
      password,
      salt,
      KEY_LEN,
      { N: params.n, r: params.r, p: params.p, maxmem: MAXMEM },
      (err, key) => {
        if (err) rejectPromise(err)
        else resolvePromise(key)
      },
    )
  })
}

/**
 * Versioned hash string: scrypt$1$N$r$p$salt$hash
 * The salt is random per user, so identical passwords never share a hash.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LEN)
  const key = await derive(password, salt, { n: N, r: R, p: P })
  return [
    ALGO,
    VERSION,
    String(N),
    String(R),
    String(P),
    salt.toString('base64'),
    key.toString('base64'),
  ].join('$')
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$')
  if (parts.length !== 7) return false
  const [algo, version, nRaw, rRaw, pRaw, saltB64, keyB64] = parts
  if (algo !== ALGO || version !== VERSION) return false

  const n = Number(nRaw)
  const r = Number(rRaw)
  const p = Number(pRaw)
  if (!Number.isInteger(n) || !Number.isInteger(r) || !Number.isInteger(p)) return false
  if (n < 1024 || n > 1 << 20 || r > 32 || p > 16) return false

  const salt = Buffer.from(saltB64, 'base64')
  const expected = Buffer.from(keyB64, 'base64')
  if (salt.length === 0 || expected.length !== KEY_LEN) return false

  const derived = await derive(password, salt, { n, r, p })
  return timingSafeEqual(derived, expected)
}

/**
 * A fixed hash of a random value. Verifying against it keeps the response
 * time of "unknown email" and "wrong password" roughly the same.
 */
export const DUMMY_HASH = await hashPassword(randomBytes(24).toString('hex'))
