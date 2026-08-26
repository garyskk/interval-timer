export async function forceRefreshApp(
  reload: () => void = () => {
    window.location.reload()
  },
): Promise<void> {
  const serviceWorker = navigator.serviceWorker
  if (serviceWorker?.getRegistrations) {
    const registrations = await serviceWorker.getRegistrations()
    await Promise.all(registrations.map((registration) => registration.unregister()))
  }

  if (typeof caches !== 'undefined') {
    const keys = await caches.keys()
    await Promise.all(keys.map((key) => caches.delete(key)))
  }

  reload()
}
