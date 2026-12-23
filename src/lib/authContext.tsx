import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react'
import type { ReactNode } from 'react'

import { authApi, AuthApiError } from './auth'
import type { AuthUser } from './auth'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

export interface AuthState {
  status: AuthStatus
  user: AuthUser | null
  pending: boolean
  error: string | null
}

type AuthAction =
  | { type: 'loading' }
  | { type: 'authenticated'; user: AuthUser }
  | { type: 'anonymous' }
  | { type: 'pending' }
  | { type: 'error'; message: string }
  | { type: 'clear-error' }

const initialState: AuthState = {
  status: 'loading',
  user: null,
  pending: false,
  error: null,
}

function reducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'loading':
      return { status: 'loading', user: null, pending: true, error: null }
    case 'authenticated':
      return { status: 'authenticated', user: action.user, pending: false, error: null }
    case 'anonymous':
      return { status: 'unauthenticated', user: null, pending: false, error: null }
    case 'pending':
      return { ...state, pending: true, error: null }
    case 'error':
      return { ...state, pending: false, error: action.message }
    case 'clear-error':
      return { ...state, error: null }
    default:
      return state
  }
}

export interface AuthContextValue extends AuthState {
  signIn: (email: string, password: string) => Promise<boolean>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
  /** Adopts a user the server already authenticated (invite or reset). */
  adopt: (user: AuthUser) => void
  clearError: () => void
}

/**
 * The context object lives at module scope so that a hot reload never swaps
 * the context identity out from under its consumers.
 */
export const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)

  const refresh = useCallback(async () => {
    try {
      const { user } = await authApi.me()
      dispatch({ type: 'authenticated', user })
    } catch (err) {
      if (err instanceof AuthApiError && err.status === 401) {
        dispatch({ type: 'anonymous' })
        return
      }
      if (err instanceof AuthApiError && (err.status === 0 || err.status >= 500)) {
        dispatch({ type: 'anonymous' })
        dispatch({ type: 'error', message: err.message })
        return
      }
      dispatch({ type: 'anonymous' })
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    dispatch({ type: 'pending' })
    try {
      const { user } = await authApi.signIn(email, password)
      dispatch({ type: 'authenticated', user })
      return true
    } catch (err) {
      const message =
        err instanceof AuthApiError ? err.message : 'Sign-in failed. Please try again.'
      dispatch({ type: 'error', message })
      return false
    }
  }, [])

  const signOut = useCallback(async () => {
    try {
      await authApi.signOut()
    } catch {
      // The server session is gone either way — drop the local state anyway.
    }
    dispatch({ type: 'anonymous' })
  }, [])

  const adopt = useCallback((user: AuthUser) => {
    dispatch({ type: 'authenticated', user })
  }, [])

  const clearError = useCallback(() => dispatch({ type: 'clear-error' }), [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, signIn, signOut, refresh, adopt, clearError }),
    [state, signIn, signOut, refresh, adopt, clearError],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
