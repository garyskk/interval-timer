import { beforeEach, describe, expect, it, vi } from 'vitest'

const release = vi.fn().mockResolvedValue(undefined)
const request = vi.fn()

beforeEach(() => {
  vi.resetModules()
  release.mockClear()
  request.mockReset().mockResolvedValue({ released: false, release })
  Object.defineProperty(globalThis.navigator, 'wakeLock', {
    configurable: true,
    writable: true,
    value: { request },
  })
})

describe('wakeLock', () => {
  it('requests a screen wake lock when desired', async () => {
    const { setWakeLockDesired } = await import('../src/lib/wakeLock')
    await setWakeLockDesired(true)
    expect(request).toHaveBeenCalledWith('screen')
  })

  it('releases the sentinel when no longer desired', async () => {
    const { setWakeLockDesired } = await import('../src/lib/wakeLock')
    await setWakeLockDesired(true)
    await setWakeLockDesired(false)
    expect(release).toHaveBeenCalledTimes(1)
  })

  it('is a no-op when the Wake Lock API is missing', async () => {
    Object.defineProperty(globalThis.navigator, 'wakeLock', {
      configurable: true,
      writable: true,
      value: undefined,
    })
    const { setWakeLockDesired } = await import('../src/lib/wakeLock')
    await expect(setWakeLockDesired(true)).resolves.toBeUndefined()
    expect(request).not.toHaveBeenCalled()
  })

  it('swallows request failures', async () => {
    request.mockRejectedValueOnce(new Error('not allowed'))
    const { setWakeLockDesired } = await import('../src/lib/wakeLock')
    await expect(setWakeLockDesired(true)).resolves.toBeUndefined()
  })
})
