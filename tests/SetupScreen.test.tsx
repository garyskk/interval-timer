import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SetupScreen } from '../src/components/SetupScreen'
import { DEFAULT_CONFIG } from '../src/lib/duration'

describe('SetupScreen', () => {
  it('renders all six fields at default values and the estimated duration', () => {
    render(<SetupScreen onStart={vi.fn()} />)

    expect(screen.getByLabelText('Prepare value')).toHaveTextContent('10s')
    expect(screen.getByLabelText('Work value')).toHaveTextContent('20s')
    expect(screen.getByLabelText('Rest value')).toHaveTextContent('10s')
    expect(screen.getByLabelText('Sets value')).toHaveTextContent('8')
    expect(screen.getByLabelText('Rounds value')).toHaveTextContent('1')
    expect(screen.getByLabelText('Round rest value')).toHaveTextContent('60s')
    expect(screen.getByLabelText(/estimated duration/i)).toHaveTextContent('04:00')
  })

  it('increments work by 5 seconds and updates the duration estimate', async () => {
    const user = userEvent.setup()
    render(<SetupScreen onStart={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: /increase work/i }))

    expect(screen.getByLabelText(/work value/i)).toHaveTextContent('25s')
    expect(screen.getByLabelText(/estimated duration/i)).toHaveTextContent('04:40')
  })

  it('increments sets and rounds by 1', async () => {
    const user = userEvent.setup()
    render(<SetupScreen onStart={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: /increase sets/i }))
    await user.click(screen.getByRole('button', { name: /increase rounds/i }))

    expect(screen.getByLabelText(/sets value/i)).toHaveTextContent('9')
    expect(screen.getByLabelText(/rounds value/i)).toHaveTextContent('2')
  })

  it('does not decrement work below 1 second', async () => {
    const user = userEvent.setup()
    render(<SetupScreen onStart={vi.fn()} initialConfig={{ ...DEFAULT_CONFIG, work: 1 }} />)

    const decrease = screen.getByRole('button', { name: /decrease work/i })
    expect(decrease).toBeDisabled()

    await user.click(decrease)
    expect(screen.getByLabelText(/work value/i)).toHaveTextContent('1s')
  })

  it('does not increment prepare above 60 seconds', async () => {
    const user = userEvent.setup()
    render(<SetupScreen onStart={vi.fn()} initialConfig={{ ...DEFAULT_CONFIG, prepare: 60 }} />)

    const increase = screen.getByRole('button', { name: /increase prepare/i })
    expect(increase).toBeDisabled()

    await user.click(increase)
    expect(screen.getByLabelText(/prepare value/i)).toHaveTextContent('60s')
  })

  it('calls onStart with the current config', async () => {
    const user = userEvent.setup()
    const onStart = vi.fn()
    render(<SetupScreen onStart={onStart} />)

    await user.click(screen.getByRole('button', { name: /increase rounds/i }))
    await user.click(screen.getByRole('button', { name: /^start$/i }))

    expect(onStart).toHaveBeenCalledTimes(1)
    expect(onStart).toHaveBeenCalledWith({ ...DEFAULT_CONFIG, rounds: 2 })
  })
})
