import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '..')

function read(relative: string): string {
  return readFileSync(resolve(root, relative), 'utf8')
}

describe('Dockerfile', () => {
  const dockerfile = read('Dockerfile')

  it('builds with oven/bun and a frozen bun.lock, not Node or npm', () => {
    expect(dockerfile).toMatch(/FROM oven\/bun/)
    expect(dockerfile).toMatch(/COPY package\.json bun\.lock/)
    expect(dockerfile).toMatch(/bun install --frozen-lockfile/)
    expect(dockerfile).toMatch(/bun run build/)
    expect(dockerfile).not.toMatch(/FROM node:/)
    expect(dockerfile).not.toMatch(/package-lock\.json/)
    expect(dockerfile).not.toMatch(/\bnpm\b/)
  })

  it('serves dist from nginx-unprivileged alpine with a healthcheck', () => {
    expect(dockerfile).toMatch(/FROM nginxinc\/nginx-unprivileged:.*alpine/)
    expect(dockerfile).toMatch(/COPY --from=builder \/app\/dist/)
    expect(dockerfile).toMatch(/HEALTHCHECK/)
    expect(dockerfile).toMatch(/EXPOSE 8080/)
  })
})

describe('compose.yml', () => {
  const compose = read('compose.yml')

  it('hardens the app service like show-your-hands', () => {
    expect(compose).toMatch(/read_only:\s*true/)
    expect(compose).toMatch(/user:\s*"101:101"/)
    expect(compose).toMatch(/no-new-privileges:true/)
    expect(compose).toMatch(/cap_drop:/)
    expect(compose).toMatch(/-\s*ALL/)
    expect(compose).toMatch(/\/tmp:noexec,nosuid/)
    expect(compose).toMatch(/\/var\/cache\/nginx/)
    expect(compose).toMatch(/cpus:\s*"0\.5"/)
    expect(compose).toMatch(/memory:\s*256M/)
    expect(compose).toMatch(/max-size:\s*"10m"/)
    expect(compose).toMatch(/healthcheck:/)
  })

  it('runs a hardened cloudflared sidecar with token from env', () => {
    expect(compose).toMatch(/image:\s*cloudflare\/cloudflared/)
    expect(compose).toMatch(/command:\s*tunnel run/)
    expect(compose).toMatch(/TUNNEL_TOKEN=\$\{CLOUDFLARE_TUNNEL_TOKEN\}/)
    expect(compose).toMatch(/TUNNEL_TRANSPORT_PROTOCOL=http2/)
    expect(compose).toMatch(/user:\s*"65532:0"/)
    expect(compose).toMatch(/condition:\s*service_healthy/)
    expect(compose).toMatch(/cpus:\s*"0\.25"/)
    expect(compose).toMatch(/memory:\s*128M/)
  })

  it('does not publish inbound host ports', () => {
    expect(compose).not.toMatch(/^\s+-\s*"8080:8080"/m)
  })
})

describe('nginx.conf', () => {
  const nginx = read('nginx.conf')

  it('serves the SPA on 8080 with gzip and cache rules', () => {
    expect(nginx).toMatch(/listen 8080/)
    expect(nginx).toMatch(/try_files \$uri \$uri\/ \/index\.html/)
    expect(nginx).toMatch(/gzip on/)
    expect(nginx).toMatch(/location \/assets\//)
    expect(nginx).toMatch(/location = \/index\.html/)
    expect(nginx).not.toMatch(/^\s*types\s*\{/m)
  })
})

describe('.dockerignore', () => {
  const dockerignore = read('.dockerignore')

  it('excludes git, deps, dist, tests, and env files', () => {
    expect(dockerignore).toMatch(/^\.git$/m)
    expect(dockerignore).toMatch(/^node_modules$/m)
    expect(dockerignore).toMatch(/^dist$/m)
    expect(dockerignore).toMatch(/^tests\/$/m)
    expect(dockerignore).toMatch(/^\.env$/m)
  })
})

describe('.env.example', () => {
  it('documents CLOUDFLARE_TUNNEL_TOKEN without a real secret', () => {
    const example = read('.env.example')
    expect(example).toMatch(/CLOUDFLARE_TUNNEL_TOKEN=/)
    expect(example).not.toMatch(/CLOUDFLARE_TUNNEL_TOKEN=.+/)
  })
})
