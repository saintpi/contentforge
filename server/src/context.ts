import type { Config } from './config.js'
import type { RateLimiter } from './rateLimit.js'
import type { Database } from './store.js'

export interface Limiters {
  /** Failed sign-ins from one IP address. */
  signinIp: RateLimiter
  /** Failed sign-ins for one email address. */
  signinEmail: RateLimiter
  /** Failed invite acceptances from one IP address. */
  acceptIp: RateLimiter
  /** Failed invite acceptances for one token. */
  acceptToken: RateLimiter
}

export interface AppContext {
  config: Config
  db: Database
  limiters: Limiters
  /** Cookies that must be attached to the response that is being written. */
  cookies: string[]
  /** Whether the Secure cookie flag applies to this request. */
  secure: boolean
}
