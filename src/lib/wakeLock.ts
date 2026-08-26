type WakeLockSentinelLike = {
  released?: boolean
  release: () => Promise<void>
}

type WakeLockApi = {
  request: (type: 'screen') => Promise<WakeLockSentinelLike>
}

let desired = false
let sentinel: WakeLockSentinelLike | null = null
let visibilityBound = false

function wakeLockApi(): WakeLockApi | undefined {
  return (navigator as Navigator & { wakeLock?: WakeLockApi }).wakeLock
}

function bindVisibilityHandler(): void {
  if (visibilityBound || typeof document === 'undefined') return
  visibilityBound = true
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && desired) {
      void acquire()
    }
  })
}

async function acquire(): Promise<void> {
  const api = wakeLockApi()
  if (!api) return
  if (sentinel && !sentinel.released) return
  try {
    sentinel = await api.request('screen')
  } catch {
    sentinel = null
  }
}

async function releaseHeld(): Promise<void> {
  if (!sentinel) return
  const held = sentinel
  sentinel = null
  try {
    await held.release()
  } catch {
    // Ignore — the lock may already have been released by the browser.
  }
}

/** Keep the screen on while `desired` is true. Safe no-op if the API is missing. */
export async function setWakeLockDesired(next: boolean): Promise<void> {
  bindVisibilityHandler()
  desired = next
  if (!next) {
    await releaseHeld()
    return
  }
  await acquire()
}
