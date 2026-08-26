import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from '../src/App'
import { DEFAULT_CONFIG } from '../src/lib/duration'
import { addHistoryEntry, loadSettings, saveSettings } from '../src/lib/storage'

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
})
