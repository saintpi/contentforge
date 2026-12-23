import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

import { Icon } from './Icon'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

/** Keeps a render fault from turning the whole studio into a blank screen. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ContentForge view crashed', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="grid h-full place-items-center px-6 py-16">
        <div className="max-w-md text-center">
          <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full border border-ember/40 bg-ember/10 text-ember">
            <Icon name="alert" size={20} />
          </span>
          <h2 className="font-display text-[16px] font-medium text-ink">This view stopped responding</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-3">
            {this.state.error.message}. Your channels and Shorts are untouched — reload the studio to
            pick up where you left off.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex h-9 items-center gap-2 rounded-[var(--radius-sm)] bg-signal px-4 font-display text-[13px] font-medium text-signal-ink"
          >
            <Icon name="refresh" size={14} />
            Reload the studio
          </button>
        </div>
      </div>
    )
  }
}
