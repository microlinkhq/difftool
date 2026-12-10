import { mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const sentApiKeys = []

mock.module('../src/microlink.js', {
  namedExports: {
    screenshot: async (_url, opts) => {
      sentApiKeys.push(opts.apiKey)
      throw new Error('stop after the first request')
    }
  }
})

const { run } = await import('../src/index.js')

test('run sends the key saved by `microlink login` before MICROLINK_API_KEY', async t => {
  const configHome = mkdtempSync(path.join(tmpdir(), 'difftool-config-'))
  const out = mkdtempSync(path.join(tmpdir(), 'difftool-out-'))
  mkdirSync(path.join(configHome, 'microlink'))
  writeFileSync(
    path.join(configHome, 'microlink', 'config.json'),
    JSON.stringify({ apiKey: 'saved_key' })
  )
  const previous = {
    XDG_CONFIG_HOME: process.env.XDG_CONFIG_HOME,
    MICROLINK_API_KEY: process.env.MICROLINK_API_KEY
  }
  process.env.XDG_CONFIG_HOME = configHome
  process.env.MICROLINK_API_KEY = 'env_key'
  t.after(() => {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    }
    rmSync(configHome, { recursive: true, force: true })
    rmSync(out, { recursive: true, force: true })
  })

  await assert.rejects(
    run({ base: 'https://example.com', head: 'https://example.org', out }),
    /stop after the first request/
  )

  assert.ok(sentApiKeys.length > 0)
  assert.deepEqual(new Set(sentApiKeys), new Set(['saved_key']))
})
