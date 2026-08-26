import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from '../src/App'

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
})
