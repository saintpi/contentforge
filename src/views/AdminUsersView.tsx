import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import { Icon } from '../components/Icon'
import { Button, EmptyState, Field, Panel, Tag, TextInput } from '../components/ui'
import { authApi, AuthApiError } from '../lib/auth'
import type { AuthUser, InviteLink, ResetLink } from '../lib/auth'
import { useAuth } from '../lib/authContext'
import { fmtDay } from '../lib/format'

function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return fmtDay(date)
}

function formatExpiry(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

function LinkCard({
  title,
  url,
  expiresAt,
  note,
  onClose,
}: {
  title: string
  url: string
  expiresAt: string
  note: string
  onClose: () => void
}) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2400)
    return () => window.clearTimeout(timer)
  }, [copied])

  return (
    <div className="cf-rise mt-3 rounded-[var(--radius-sm)] border border-signal/35 bg-signal/8 px-3 py-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-[12px] uppercase tracking-[0.14em] text-signal">
          {title}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss"
          className="-mr-1 -mt-1 grid h-6 w-6 shrink-0 place-items-center rounded text-ink-3 hover:bg-panel-3 hover:text-ink"
        >
          <Icon name="close" size={13} />
        </button>
      </div>
      <p className="mt-1.5 text-[12px] leading-snug text-ink-3">{note}</p>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
        <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-[var(--radius-xs)] border border-line bg-panel-2 px-2 py-1.5 font-mono text-[11.5px] text-ink">
          {url}
        </code>
        <Button
          variant="outline"
          size="sm"
          icon="link"
          onClick={async () => {
            const ok = await copyToClipboard(url)
            setCopied(ok)
          }}
        >
          {copied ? 'Copied' : 'Copy link'}
        </Button>
      </div>
      <p className="mt-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-3">
        Expires {formatExpiry(expiresAt)}
      </p>
    </div>
  )
}

export function AdminUsersView() {
  const { user } = useAuth()
  const [users, setUsers] = useState<AuthUser[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteName, setInviteName] = useState('')
  const [invite, setInvite] = useState<InviteLink | null>(null)
  const [reset, setReset] = useState<ResetLink | null>(null)

  const isAdmin = user?.role === 'admin'

  const load = useCallback(async () => {
    try {
      const { users: list } = await authApi.listUsers()
      setUsers(list)
      setError(null)
    } catch (err) {
      setError(err instanceof AuthApiError ? err.message : 'Could not load the team.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (isAdmin) void load()
    else setLoading(false)
  }, [isAdmin, load])

  if (!isAdmin) {
    return (
      <div className="mx-auto w-full max-w-[1100px] px-4 py-5 sm:px-6 lg:px-7">
        <EmptyState
          icon="shield"
          title="Admins only"
          body="Managing accounts and invite links is limited to workspace admins."
        />
      </div>
    )
  }

  const run = async (action: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(err instanceof AuthApiError ? err.message : 'That action did not go through.')
    } finally {
      setBusy(false)
    }
  }

  const onCreateInvite = (event: FormEvent) => {
    event.preventDefault()
    void run(async () => {
      const { invite: link } = await authApi.createInvite(
        inviteEmail.trim(),
        inviteName.trim() || undefined,
      )
      setInvite(link)
      setInviteEmail('')
      setInviteName('')
      await load()
    })
  }

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-5 sm:px-6 lg:px-7">
      <div className="min-w-0">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-ink-3">
          Access
        </p>
        <h1 className="mt-1 font-display text-[22px] font-semibold tracking-tight text-ink sm:text-[26px]">
          Team &amp; access
        </h1>
        <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-ink-3">
          ContentForge is invite-only. Create an invite, hand over the one-time link, and manage
          who can reach this workspace.
        </p>
      </div>

      {error ? (
        <p className="mt-4 flex items-start gap-2 rounded-[var(--radius-sm)] border border-ember/35 bg-ember/10 px-3 py-2.5 text-[12.5px] leading-snug text-ember">
          <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
          {error}
        </p>
      ) : null}

      {/* ------------------------------------------------------- new invite */}
      <Panel title="Create an invite" className="mt-5" action={<Tag icon="lock">7 day link</Tag>}>
        <form
          className="grid gap-4 px-3.5 py-3.5 sm:grid-cols-[1.4fr_1fr_auto] sm:items-end"
          onSubmit={onCreateInvite}
        >
          <Field label="Email">
            <TextInput
              type="email"
              icon="send"
              autoComplete="off"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="editor@studio.com"
            />
          </Field>
          <Field label="Name" hint="Optional">
            <TextInput
              type="text"
              icon="pencil"
              autoComplete="off"
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="Sam Rivera"
            />
          </Field>
          <Button type="submit" variant="primary" icon="plus" disabled={busy}>
            Invite
          </Button>
        </form>

        {invite ? (
          <div className="px-3.5 pb-3.5">
            <LinkCard
              title="Invite link — shown once"
              url={invite.url}
              expiresAt={invite.expiresAt}
              note={`Send this to ${invite.email}. It works once and cannot be recovered later.`}
              onClose={() => setInvite(null)}
            />
          </div>
        ) : null}
      </Panel>

      {/* ------------------------------------------------------------ roster */}
      <Panel title="People" className="mt-4" action={<Tag icon="shield">{users.length}</Tag>}>
        {loading ? (
          <p className="px-3.5 py-6 text-center text-[13px] text-ink-3">Loading the roster…</p>
        ) : users.length === 0 ? (
          <p className="px-3.5 py-6 text-center text-[13px] text-ink-3">No accounts yet.</p>
        ) : (
          <ul className="divide-y divide-line-soft">
            {users.map((member) => (
              <li
                key={member.id}
                className="flex flex-col gap-3 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line bg-panel-2 font-display text-[12px] uppercase text-ink-2">
                    {member.email.slice(0, 1)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-[13px] text-ink">{member.name}</p>
                    <p className="truncate text-[12px] text-ink-3">{member.email}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <Tag tint={member.role === 'admin' ? 'signal' : 'default'}>{member.role}</Tag>
                  {member.disabled ? <Tag tint="ember">disabled</Tag> : null}
                  {member.mustChangePassword ? <Tag tint="amber">reset pending</Tag> : null}
                  <span className="hidden font-mono text-[10.5px] text-ink-3 sm:inline">
                    joined {formatDate(member.createdAt)}
                  </span>

                  {member.id !== user?.id ? (
                    <Button
                      variant={member.disabled ? 'outline' : 'danger'}
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void run(async () => {
                          await authApi.setDisabled(member.id, !member.disabled)
                          await load()
                        })
                      }
                    >
                      {member.disabled ? 'Enable' : 'Disable'}
                    </Button>
                  ) : null}

                  <Button
                    variant="quiet"
                    size="sm"
                    icon="refresh"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        const { reset: link } = await authApi.passwordReset(member.id)
                        setReset(link)
                        await load()
                      })
                    }
                  >
                    Reset password
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {reset ? (
        <Panel title="Password reset link" className="mt-4">
          <div className="px-3.5 py-3.5">
            <LinkCard
              title="Reset link — shown once"
              url={reset.url}
              expiresAt={reset.expiresAt}
              note={`Send this to ${reset.email}. It works once and signs them in with a new password.`}
              onClose={() => setReset(null)}
            />
          </div>
        </Panel>
      ) : null}
    </div>
  )
}
