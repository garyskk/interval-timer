import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'

/** Same artwork as `public/favicon.svg`. */
const CLOCK = `
  <circle cx="16" cy="16" r="10" stroke="#34d399" stroke-width="2"/>
  <path d="M16 10v6l4 2" stroke="#34d399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
`

function iconSvg(opts: { rounded: boolean; contentScale: number }): string {
  const rx = opts.rounded ? 8 : 0
  const artwork =
    opts.contentScale === 1
      ? CLOCK
      : `<g transform="translate(16 16) scale(${opts.contentScale}) translate(-16 -16)">${CLOCK}</g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">
  <rect width="32" height="32" rx="${rx}" fill="#022c22"/>
  ${artwork}
</svg>`
}

function renderPng(svg: string, size: number): Buffer {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: size },
    background: 'rgba(0,0,0,0)',
  })
  return Buffer.from(resvg.render().asPng())
}

const out = resolve(import.meta.dirname, '../public')
const favicon = iconSvg({ rounded: true, contentScale: 1 })
const square = iconSvg({ rounded: false, contentScale: 1 })
const maskable = iconSvg({ rounded: false, contentScale: 0.72 })

writeFileSync(resolve(out, 'pwa-192x192.png'), renderPng(favicon, 192))
writeFileSync(resolve(out, 'pwa-512x512.png'), renderPng(favicon, 512))
writeFileSync(resolve(out, 'apple-touch-icon.png'), renderPng(square, 180))
writeFileSync(resolve(out, 'maskable-icon-512x512.png'), renderPng(maskable, 512))
