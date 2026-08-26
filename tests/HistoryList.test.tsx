import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { HistoryList } from '../src/components/HistoryList'
import { DEFAULT_CONFIG } from '../src/lib/duration'
import type { WorkoutRecord } from '../src/lib/storage'

const records: WorkoutRecord[] = [
  {
    id: 'newer',
    at: '2026-08-26T15:00:00.000Z',
    elapsedMs: 60_000,
    finished: false,
    round: 1,
    set: 3,
    config: DEFAULT_CONFIG,
  },
  {
    id: 'older',
    at: '2026-08-26T12:00:00.000Z',
    elapsedMs: 240_000,
    finished: true,
    round: 1,
    set: 8,
    config: DEFAULT_CONFIG,
  },
]

describe('HistoryList', () => {
  it('shows an empty state', () => {
    render(<HistoryList entries={[]} onDelete={vi.fn()} onBack={vi.fn()} onUse={vi.fn()} />)
    expect(screen.getByText(/no workouts yet/i)).toBeInTheDocument()
  })

  it('lists finished and stopped workouts with elapsed time', () => {
    render(<HistoryList entries={records} onDelete={vi.fn()} onBack={vi.fn()} onUse={vi.fn()} />)
    expect(screen.getByText('Stopped')).toBeInTheDocument()
    expect(screen.getByText('Finished')).toBeInTheDocument()
    expect(screen.getByText('01:00')).toBeInTheDocument()
    expect(screen.getByText('04:00')).toBeInTheDocument()
  })

  it('deletes a workout and goes back', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()
    const onBack = vi.fn()
    render(<HistoryList entries={records} onDelete={onDelete} onBack={onBack} onUse={vi.fn()} />)

    await user.click(screen.getAllByRole('button', { name: /delete workout/i })[0])
    expect(onDelete).toHaveBeenCalledWith('newer')

    await user.click(screen.getByRole('button', { name: /^back$/i }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('uses a workout program without deleting it', async () => {
    const user = userEvent.setup()
    const onUse = vi.fn()
    const onDelete = vi.fn()
    render(
      <HistoryList entries={records} onDelete={onDelete} onBack={vi.fn()} onUse={onUse} />,
    )

    await user.click(screen.getAllByRole('button', { name: /use this program/i })[0])
    expect(onUse).toHaveBeenCalledWith(records[0].config)
    expect(onDelete).not.toHaveBeenCalled()
  })
})
