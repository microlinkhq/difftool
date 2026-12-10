import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { resolveApiKey } from '../src/api-key.js'

const withEnv = (t, { savedApiKey, envApiKey }) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'difftool-config-'))
  if (savedApiKey !== undefined) {
    mkdirSync(path.join(dir, 'microlink'))
    writeFileSync(
      path.join(dir, 'microlink', 'config.json'),
      JSON.stringify({ apiKey: savedApiKey })
    )
  }
  const previous = {
    XDG_CONFIG_HOME: process.env.XDG_CONFIG_HOME,
    MICROLINK_API_KEY: process.env.MICROLINK_API_KEY
  }
  process.env.XDG_CONFIG_HOME = dir
  if (envApiKey === undefined) delete process.env.MICROLINK_API_KEY
  else process.env.MICROLINK_API_KEY = envApiKey
  t.after(() => {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    }
    rmSync(dir, { recursive: true, force: true })
  })
}

test('the key saved by `microlink login` wins over MICROLINK_API_KEY, like the microlink CLI', t => {
  withEnv(t, { savedApiKey: 'saved_key', envApiKey: 'env_key' })
  assert.equal(resolveApiKey(), 'saved_key')
})

test('MICROLINK_API_KEY is used when nobody is logged in, as on a CI runner', t => {
  withEnv(t, { envApiKey: 'env_key' })
  assert.equal(resolveApiKey(), 'env_key')
})

test('an empty saved key falls back to MICROLINK_API_KEY', t => {
  withEnv(t, { savedApiKey: '', envApiKey: 'env_key' })
  assert.equal(resolveApiKey(), 'env_key')
})

test('no saved login and no env var means the free tier', t => {
  withEnv(t, {})
  assert.equal(resolveApiKey(), undefined)
})
