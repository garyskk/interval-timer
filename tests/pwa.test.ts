import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '..')

function isPng(relative: string): boolean {
  const buf = readFileSync(resolve(root, relative))
  return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47
}

describe('PWA assets', () => {
  it('includes PNG icons for install and maskable purpose', () => {
    expect(isPng('public/pwa-192x192.png')).toBe(true)
    expect(isPng('public/pwa-512x512.png')).toBe(true)
    expect(isPng('public/maskable-icon-512x512.png')).toBe(true)
    expect(isPng('public/apple-touch-icon.png')).toBe(true)
  })

  it('rasterizes the favicon clock path, not a pixel sketch', () => {
    const generator = readFileSync(resolve(root, 'scripts/generate-pwa-icons.ts'), 'utf8')
    const favicon = readFileSync(resolve(root, 'public/favicon.svg'), 'utf8')
    expect(favicon).toContain('M16 10v6l4 2')
    expect(generator).toContain('M16 10v6l4 2')
    expect(generator).toContain('@resvg/resvg-js')
  })

  it('declares apple web-app meta tags and theme color', () => {
    const html = readFileSync(resolve(root, 'index.html'), 'utf8')
    expect(html).toMatch(/apple-mobile-web-app-capable/)
    expect(html).toMatch(/apple-touch-icon/)
    expect(html).toMatch(/theme-color/)
  })

  it('configures VitePWA for standalone display', () => {
    const config = readFileSync(resolve(root, 'vite.config.ts'), 'utf8')
    expect(config).toMatch(/VitePWA/)
    expect(config).toMatch(/standalone/)
    expect(config).toMatch(/maskable/)
    expect(config).toMatch(/autoUpdate/)
  })
})
