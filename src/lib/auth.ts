/**
 * Thin client for the ContentForge auth API.
 *
 * The session lives in an httpOnly cookie, so the browser sends it with every
 * same-origin request. The CSRF cookie is readable by JS and is copied into
 * the X-CSRF-Token header on every state-changing call (double submit).
 */

export type AuthRole = 'admin' | 'member'

export interface AuthUser {
  id: string
  email: string
  name: string
  role: AuthRole
  disabled: boolean
  mustChangePassword: boolean
  createdAt: string
  lastLoginAt: string | null
}

export interface InviteLink {
  email: string
  name: string | null
  expiresAt: string
  token: string
  url: string
}

export interface ResetLink {
  userId: string
  email: string
  expiresAt: string
  token: string
  url: string
}

const CSRF_COOKIE = 'cf_csrf'

export class AuthApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'AuthApiError'
    this.status = status
  }
}

export function csrfToken(): string {
  const row = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(`${CSRF_COOKIE}=`))
  if (!row) return ''
  try {
    return decodeURIComponent(row.slice(CSRF_COOKIE.length + 1))
  } catch {
    return row.slice(CSRF_COOKIE.length + 1)
  }
}

async function request<T>(
  path: string,
  init?: { method?: string; body?: unknown },
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const token = csrfToken()
  if (token) headers['X-CSRF-Token'] = token

  let response: Response
  try {
    response = await fetch(path, {
      method: init?.method ?? 'GET',
      credentials: 'same-origin',
      headers,
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    })
  } catch {
    throw new AuthApiError('The server is unreachable.', 0)
  }

  const text = await response.text()
  let payload: unknown = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const body = (payload ?? {}) as { message?: string; error?: string }
    const message =
      body.message ?? body.error ?? `The request failed (${response.status}).`
    throw new AuthApiError(message, response.status)
  }

  return payload as T
}

export interface SetupStatus {
  /** True while the workspace has no accounts at all. */
  needsSetup: boolean
}

export const authApi = {
  setupStatus: () => request<SetupStatus>('/api/auth/setup-status'),

  /** Creates the first admin. Needs the SETUP_TOKEN from the deployment. */
  setup: (token: string, email: string, name: string, password: string) =>
    request<{ user: AuthUser }>('/api/auth/setup', {
      method: 'POST',
      body: { token, email, name, password },
    }),

  me: () => request<{ user: AuthUser }>('/api/auth/me'),

  signIn: (email: string, password: string) =>
    request<{ user: AuthUser }>('/api/auth/signin', {
      method: 'POST',
      body: { email, password },
    }),

  signOut: () => request<{ ok: boolean }>('/api/auth/signout', { method: 'POST' }),

  createInvite: (email: string, name?: string) =>
    request<{ invite: InviteLink }>('/api/auth/invites', {
      method: 'POST',
      body: { email, name },
    }),

  acceptInvite: (token: string, name: string, password: string) =>
    request<{ user: AuthUser }>('/api/auth/invites/accept', {
      method: 'POST',
      body: { token, name, password },
    }),

  listUsers: () => request<{ users: AuthUser[] }>('/api/auth/users'),

  setDisabled: (userId: string, disabled: boolean) =>
    request<{ user: AuthUser }>(
      `/api/auth/users/${encodeURIComponent(userId)}/${disabled ? 'disable' : 'enable'}`,
      { method: 'POST' },
    ),

  passwordReset: (userId: string) =>
    request<{ reset: ResetLink }>(
      `/api/auth/users/${encodeURIComponent(userId)}/password-reset`,
      { method: 'POST' },
    ),

  acceptPasswordReset: (token: string, password: string) =>
    request<{ user: AuthUser }>('/api/auth/password-reset', {
      method: 'POST',
      body: { token, password },
    }),
}
