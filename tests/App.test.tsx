import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from '../src/App'
import { DEFAULT_CONFIG } from '../src/lib/duration'
import { forceRefreshApp } from '../src/lib/pwaRefresh'
import { addHistoryEntry, loadSettings, saveSettings } from '../src/lib/storage'

vi.mock('../src/lib/pwaRefresh', () => ({
  forceRefreshApp: vi.fn(),
}))

describe('App', () => {
  it('starts a run from setup and shows the prepare screen', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /^start$/i }))

    expect(screen.getByText('Prepare')).toBeInTheDocument()
    expect(screen.getByLabelText(/remaining/i)).toHaveTextContent('00:10')
    expect(screen.getByRole('button', { name: /^pause$/i })).toBeInTheDocument()
    expect(screen.queryByLabelText('Work value')).not.toBeInTheDocument()
  })

  it('restores last-used settings on load', () => {
    saveSettings({ ...DEFAULT_CONFIG, work: 45, rounds: 3 })
    render(<App />)
    expect(screen.getByLabelText('Work value')).toHaveTextContent('45s')
    expect(screen.getByLabelText('Rounds value')).toHaveTextContent('3')
  })

  it('saves settings when Start is pressed', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /increase work/i }))
    await user.click(screen.getByRole('button', { name: /^start$/i }))

    expect(loadSettings().work).toBe(21)
  })

  it('lists stored workouts and deletes them from History', async () => {
    const user = userEvent.setup()
    addHistoryEntry({
      at: '2026-08-26T12:00:00.000Z',
      elapsedMs: 240_000,
      finished: true,
      round: 1,
      set: 8,
      config: DEFAULT_CONFIG,
    })
    render(<App />)

    await user.click(screen.getByRole('button', { name: /^history$/i }))
    expect(screen.getByText('Finished')).toBeInTheDocument()
    expect(screen.getByText('04:00')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /delete workout/i }))
    expect(screen.getByText(/no workouts yet/i)).toBeInTheDocument()
  })

  it('applies a history program onto the setup screen', async () => {
    const user = userEvent.setup()
    addHistoryEntry({
      at: '2026-08-26T12:00:00.000Z',
      elapsedMs: 240_000,
      finished: true,
      round: 1,
      set: 8,
      config: { ...DEFAULT_CONFIG, work: 45, rest: 15, sets: 6, rounds: 2 },
    })
    render(<App />)

    await user.click(screen.getByRole('button', { name: /^history$/i }))
    await user.click(screen.getByRole('button', { name: /use this program/i }))

    expect(screen.getByLabelText('Work value')).toHaveTextContent('45s')
    expect(screen.getByLabelText('Rest value')).toHaveTextContent('15s')
    expect(screen.getByLabelText('Sets value')).toHaveTextContent('6')
    expect(screen.getByLabelText('Rounds value')).toHaveTextContent('2')
    expect(loadSettings().work).toBe(45)
    expect(loadSettings().rounds).toBe(2)
  })

  it('force-refreshes the PWA from the setup screen, not the run screen', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /reload app to get the latest version/i }))
    expect(forceRefreshApp).toHaveBeenCalledOnce()

    await user.click(screen.getByRole('button', { name: /^start$/i }))
    expect(screen.queryByRole('button', { name: /reload app to get the latest version/i })).not.toBeInTheDocument()
  })
})
