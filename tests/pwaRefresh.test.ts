import { afterEach, describe, expect, it, vi } from 'vitest'
import { forceRefreshApp } from '../src/lib/pwaRefresh'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('forceRefreshApp', () => {
  it('unregisters service workers, clears caches, then reloads', async () => {
    const unregister = vi.fn().mockResolvedValue(true)
    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistrations: vi.fn().mockResolvedValue([{ unregister }]),
      },
    })
    const cacheDelete = vi.fn().mockResolvedValue(true)
    vi.stubGlobal('caches', {
      keys: vi.fn().mockResolvedValue(['workbox-precache', 'runtime']),
      delete: cacheDelete,
    })
    const reload = vi.fn()

    await forceRefreshApp(reload)

    expect(unregister).toHaveBeenCalledOnce()
    expect(cacheDelete).toHaveBeenCalledWith('workbox-precache')
    expect(cacheDelete).toHaveBeenCalledWith('runtime')
    expect(reload).toHaveBeenCalledOnce()
  })

  it('still reloads when service workers and caches are missing', async () => {
    vi.stubGlobal('navigator', {})
    const reload = vi.fn()

    await forceRefreshApp(reload)

    expect(reload).toHaveBeenCalledOnce()
  })
})
