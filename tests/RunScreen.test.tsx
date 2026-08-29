import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CompleteSummary } from '../src/components/CompleteSummary'
import { RunScreen } from '../src/components/RunScreen'
import { DEFAULT_CONFIG, type TimerConfig } from '../src/lib/duration'
import type { TimerSnapshot } from '../src/lib/timerEngine'

const config: TimerConfig = DEFAULT_CONFIG

function snap(overrides: Partial<TimerSnapshot> = {}): TimerSnapshot {
  return {
    status: 'running',
    phase: 'work',
    remainingMs: 20_000,
    phaseDurationMs: 20_000,
    set: 3,
    round: 1,
    sets: 8,
    rounds: 2,
    elapsedMs: 50_000,
    finished: false,
    ...overrides,
  }
}

const noop = {
  onPause: vi.fn(),
  onResume: vi.fn(),
  onSkip: vi.fn(),
  onEnd: vi.fn(),
  onStartAgain: vi.fn(),
  onEdit: vi.fn(),
}

describe('RunScreen', () => {
  it('shows remaining time, phase, round, and set', () => {
    render(<RunScreen snapshot={snap()} config={config} {...noop} />)

    expect(screen.getByLabelText(/remaining/i)).toHaveTextContent('00:20')
    expect(screen.getByText('Work')).toBeInTheDocument()
    expect(screen.getByLabelText(/round 1 of 2/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/set 3 of 8/i)).toBeInTheDocument()
  })

  it('uses phase colors for prepare, work, rest, and round rest', () => {
    const { rerender } = render(<RunScreen snapshot={snap({ phase: 'prepare' })} config={config} {...noop} />)
    expect(screen.getByTestId('run-screen')).toHaveClass('bg-yellow-400')

    rerender(<RunScreen snapshot={snap({ phase: 'work' })} config={config} {...noop} />)
    expect(screen.getByTestId('run-screen')).toHaveClass('bg-emerald-500')

    rerender(<RunScreen snapshot={snap({ phase: 'rest' })} config={config} {...noop} />)
    expect(screen.getByTestId('run-screen')).toHaveClass('bg-blue-500')

    rerender(<RunScreen snapshot={snap({ phase: 'roundRest' })} config={config} {...noop} />)
    expect(screen.getByTestId('run-screen')).toHaveClass('bg-indigo-500')
    expect(screen.getByText('Round rest')).toBeInTheDocument()
  })

  it('ceils remaining milliseconds to whole seconds', () => {
    render(<RunScreen snapshot={snap({ remainingMs: 12_500 })} config={config} {...noop} />)
    expect(screen.getByLabelText(/remaining/i)).toHaveTextContent('00:13')
  })

  it('shows a circular phase progress ring that depletes with remaining time', () => {
    const { rerender } = render(
      <RunScreen
        snapshot={snap({ remainingMs: 10_000, phaseDurationMs: 20_000 })}
        config={config}
        {...noop}
      />,
    )
    const progress = screen.getByTestId('phase-progress')
    expect(progress).toBeInTheDocument()
    expect(progress).toHaveAttribute('data-progress', '0.5')

    rerender(
      <RunScreen
        snapshot={snap({ remainingMs: 0, phaseDurationMs: 20_000 })}
        config={config}
        {...noop}
      />,
    )
    expect(screen.getByTestId('phase-progress')).toHaveAttribute('data-progress', '0')

    rerender(
      <RunScreen
        snapshot={snap({ remainingMs: 20_000, phaseDurationMs: 20_000 })}
        config={config}
        {...noop}
      />,
    )
    expect(screen.getByTestId('phase-progress')).toHaveAttribute('data-progress', '1')
  })

  it('uses larger pause and skip controls', () => {
    render(<RunScreen snapshot={snap()} config={config} {...noop} />)
    expect(screen.getByRole('button', { name: /^pause$/i })).toHaveClass('min-h-20', 'text-3xl')
    expect(screen.getByRole('button', { name: /^skip$/i })).toHaveClass('min-h-16', 'text-xl')
    expect(screen.getByRole('button', { name: /^end$/i })).toHaveClass('min-h-16', 'text-xl')
  })

  it('calls onPause, onResume, and onSkip', async () => {
    const user = userEvent.setup()
    const onPause = vi.fn()
    const onResume = vi.fn()
    const onSkip = vi.fn()
    const { rerender } = render(
      <RunScreen snapshot={snap()} config={config} {...noop} onPause={onPause} onSkip={onSkip} />,
    )

    await user.click(screen.getByRole('button', { name: /^pause$/i }))
    expect(onPause).toHaveBeenCalledTimes(1)

    rerender(
      <RunScreen
        snapshot={snap({ status: 'paused' })}
        config={config}
        {...noop}
        onResume={onResume}
        onSkip={onSkip}
      />,
    )
    expect(screen.getByText(/paused/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^resume$/i }))
    expect(onResume).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: /^skip$/i }))
    expect(onSkip).toHaveBeenCalledTimes(1)
  })

  it('asks for confirmation before ending', async () => {
    const user = userEvent.setup()
    const onEnd = vi.fn()
    render(<RunScreen snapshot={snap()} config={config} {...noop} onEnd={onEnd} />)

    await user.click(screen.getByRole('button', { name: /^end$/i }))
    expect(onEnd).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: /end workout/i })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^cancel$/i }))
    expect(onEnd).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^end$/i }))
    await user.click(screen.getByRole('button', { name: /^end now$/i }))
    expect(onEnd).toHaveBeenCalledTimes(1)
  })

  it('toggles mute from the run screen', async () => {
    const user = userEvent.setup()
    const onToggleMute = vi.fn()
    render(
      <RunScreen snapshot={snap()} config={config} {...noop} muted={false} onToggleMute={onToggleMute} />,
    )
    await user.click(screen.getByRole('button', { name: /mute sounds/i }))
    expect(onToggleMute).toHaveBeenCalledTimes(1)
  })
})

describe('CompleteSummary', () => {
  it('shows a finished workout with elapsed time and config, then Start again / Edit', async () => {
    const user = userEvent.setup()
    const onStartAgain = vi.fn()
    const onEdit = vi.fn()
    render(
      <CompleteSummary
        config={config}
        elapsedMs={240_000}
        finished
        onStartAgain={onStartAgain}
        onEdit={onEdit}
      />,
    )

    expect(screen.getByText('Finished')).toBeInTheDocument()
    expect(screen.getByLabelText(/elapsed/i)).toHaveTextContent('04:00')
    expect(screen.getByText(/20s work/i)).toBeInTheDocument()
    expect(screen.getByTestId('complete-summary')).toHaveClass('bg-slate-800')

    await user.click(screen.getByRole('button', { name: /start again/i }))
    expect(onStartAgain).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: /^edit$/i }))
    expect(onEdit).toHaveBeenCalledTimes(1)
  })

  it('labels an abandoned run as Stopped', () => {
    render(
      <CompleteSummary
        config={config}
        elapsedMs={15_000}
        finished={false}
        onStartAgain={vi.fn()}
        onEdit={vi.fn()}
      />,
    )
    expect(screen.getByText('Stopped')).toBeInTheDocument()
  })
})

describe('RunScreen complete phase', () => {
  it('renders CompleteSummary when the snapshot is complete', () => {
    render(
      <RunScreen
        snapshot={snap({ status: 'complete', phase: 'complete', remainingMs: 0, finished: true, elapsedMs: 240_000 })}
        config={config}
        {...noop}
      />,
    )
    expect(screen.getByText('Finished')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /start again/i })).toBeInTheDocument()
  })
})
