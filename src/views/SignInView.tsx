import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import { Wordmark } from '../components/AppShell'
import { Icon } from '../components/Icon'
import { Button, Field, IconButton, TextInput } from '../components/ui'
import { authApi, AuthApiError } from '../lib/auth'
import { useAuth } from '../lib/authContext'
import { applyTheme, getStoredTheme } from '../lib/theme'
import type { Theme } from '../lib/theme'

type GateMode = 'signin' | 'invite' | 'reset'

interface GateRoute {
  mode: GateMode
  token: string
}

/** Invite and reset links carry their one-time token in the hash. */
function readGateRoute(): GateRoute {
  const parts = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  if (parts[0] === 'invite' && parts[1]) return { mode: 'invite', token: parts[1] }
  if (parts[0] === 'reset' && parts[1]) return { mode: 'reset', token: parts[1] }
  return { mode: 'signin', token: '' }
}

function useGateRoute(): GateRoute {
  const [route, setRoute] = useState<GateRoute>(readGateRoute)

  useEffect(() => {
    const onChange = () => setRoute(readGateRoute())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return route
}

const COPY: Record<
  GateMode,
  { eyebrow: string; title: string; blurb: string; action: string }
> = {
  signin: {
    eyebrow: 'Members only',
    title: 'Sign in to ContentForge',
    blurb: 'This workspace is invite-only. Use the account an admin created for you.',
    action: 'Sign in',
  },
  invite: {
    eyebrow: 'Invitation',
    title: 'Set up your account',
    blurb: 'This link works once and expires after seven days. Pick a name and a password.',
    action: 'Join the workspace',
  },
  reset: {
    eyebrow: 'Password reset',
    title: 'Choose a new password',
    blurb: 'This link works once. Setting a new password signs you in on this device.',
    action: 'Save the new password',
  },
}

export function SignInView() {
  const { signIn, adopt, error, clearError } = useAuth()
  const route = useGateRoute()
  const [theme, setTheme] = useState<Theme>(getStoredTheme)

  useEffect(() => applyTheme(theme), [theme])

  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  const copy = COPY[route.mode]
  const message = localError ?? error

  useEffect(() => {
    setLocalError(null)
    clearError()
  }, [route.mode, clearError])

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    setLocalError(null)
    clearError()
    setBusy(true)

    try {
      if (route.mode === 'signin') {
        const ok = await signIn(email.trim(), password)
        if (!ok) return
        return
      }

      if (route.mode === 'invite') {
        if (!name.trim()) {
          setLocalError('Tell us your name.')
          return
        }
        if (password.length < 8) {
          setLocalError('Use at least 8 characters for the password.')
          return
        }
        const { user } = await authApi.acceptInvite(route.token, name.trim(), password)
        adopt(user)
        return
      }

      if (password.length < 8) {
        setLocalError('Use at least 8 characters for the password.')
        return
      }
      if (password !== confirm) {
        setLocalError('The two passwords do not match.')
        return
      }
      const { user } = await authApi.acceptPasswordReset(route.token, password)
      adopt(user)
    } catch (err) {
      setLocalError(
        err instanceof AuthApiError ? err.message : 'Something went wrong. Try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="cf-blueprint relative flex min-h-full items-center justify-center bg-void px-4 py-8">
      <div className="absolute right-4 top-4">
        <IconButton
          icon={theme === 'dark' ? 'sun' : 'moon'}
          label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          onClick={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
        />
      </div>
      <div className="w-full max-w-[400px]">
        <div className="flex justify-center">
          <Wordmark />
        </div>

        <div className="cf-panel-lit mt-5 rounded-[var(--radius-md)] border border-line bg-panel p-5 sm:p-6">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-ink-3">
            {copy.eyebrow}
          </p>
          <h1 className="mt-1 font-display text-[19px] font-semibold tracking-tight text-ink sm:text-[21px]">
            {copy.title}
          </h1>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-3">{copy.blurb}</p>

          <form className="mt-5 space-y-3.5" onSubmit={onSubmit}>
            {route.mode === 'signin' ? (
              <Field label="Email">
                <TextInput
                  type="email"
                  icon="send"
                  autoComplete="username"
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@studio.com"
                />
              </Field>
            ) : null}

            {route.mode === 'invite' ? (
              <Field label="Your name">
                <TextInput
                  type="text"
                  icon="pencil"
                  autoComplete="name"
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sam Rivera"
                />
              </Field>
            ) : null}

            <Field
              label={route.mode === 'signin' ? 'Password' : 'New password'}
              hint={route.mode === 'signin' ? undefined : 'At least 8 characters.'}
            >
              <TextInput
                type="password"
                icon="lock"
                autoComplete={route.mode === 'signin' ? 'current-password' : 'new-password'}
                autoFocus={route.mode === 'reset'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </Field>

            {route.mode === 'reset' ? (
              <Field label="Confirm password">
                <TextInput
                  type="password"
                  icon="lock"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="••••••••"
                />
              </Field>
            ) : null}

            {message ? (
              <p className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-ember/35 bg-ember/10 px-2.5 py-2 text-[12.5px] leading-snug text-ember">
                <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
                {message}
              </p>
            ) : null}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={busy}
            >
              {busy ? 'Working…' : copy.action}
            </Button>
          </form>
        </div>

        <p className="mt-4 text-center text-[11.5px] leading-relaxed text-ink-3">
          Invite-only workspace — ask an admin for an invite link.
        </p>
      </div>
    </div>
  )
}
