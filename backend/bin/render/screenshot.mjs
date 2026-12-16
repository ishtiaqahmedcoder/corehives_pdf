// Full-page screenshot via headless Chrome/Edge and the DevTools protocol.
// No npm dependencies (uses Node's built-in WebSocket).
// Usage: node screenshot.mjs <browser-binary> <url> <output-file> <png|jpg>
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [, , browserPath, url, outFile, format = 'png'] = process.argv
const WIDTH = 1280
const MAX_HEIGHT = 12000
const profile = mkdtempSync(join(tmpdir(), 'pdfhives-render-'))

const browser = spawn(
  browserPath,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--mute-audio',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
)

function cleanup(code) {
  try { browser.kill() } catch {}
  setTimeout(() => {
    try { rmSync(profile, { recursive: true, force: true }) } catch {}
    process.exit(code)
  }, 300)
}

const killTimer = setTimeout(() => { console.error('timeout'); cleanup(3) }, 50000)

let buffer = ''
browser.stderr.on('data', (chunk) => {
  buffer += chunk.toString()
  const match = buffer.match(/DevTools listening on (ws:\/\/\S+)/)
  if (match) { buffer = ''; run(match[1]).catch((e) => { console.error(String(e)); cleanup(2) }) }
})
browser.on('error', (e) => { console.error(String(e)); cleanup(2) })

async function run(wsUrl) {
  const ws = new WebSocket(wsUrl)
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })

  let id = 0
  const pending = new Map()
  const listeners = []
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data)
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id)
      pending.delete(msg.id)
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result)
    } else if (msg.method) {
      listeners.forEach((fn) => fn(msg))
    }
  }
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const messageId = ++id
      pending.set(messageId, { resolve, reject })
      ws.send(JSON.stringify({ id: messageId, method, params, sessionId }))
    })

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  const call = (method, params) => send(method, params, sessionId)

  await call('Page.enable')
  await call('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: 900, deviceScaleFactor: 1, mobile: false })
  await call('Emulation.setUserAgentOverride', {
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  })

  const loaded = new Promise((resolve) => {
    listeners.push((msg) => { if (msg.method === 'Page.loadEventFired' && msg.sessionId === sessionId) resolve() })
    setTimeout(resolve, 25000)
  })
  const nav = await call('Page.navigate', { url })
  if (nav.errorText) { console.error(nav.errorText); cleanup(4); return }
  await loaded
  await new Promise((r) => setTimeout(r, 1500))

  // Scroll through the page once so lazy-loaded images/sections get requested.
  await call('Runtime.evaluate', {
    awaitPromise: true,
    expression: `(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < Math.min(h, ${MAX_HEIGHT}); y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 600)); })()`,
  }).catch(() => {})

  const metrics = await call('Page.getLayoutMetrics')
  const height = Math.min(Math.ceil(metrics.cssContentSize?.height ?? metrics.contentSize.height), MAX_HEIGHT)
  await call('Emulation.setDeviceMetricsOverride', { width: WIDTH, height, deviceScaleFactor: 1, mobile: false })

  const shot = await call('Page.captureScreenshot', {
    format: format === 'jpg' ? 'jpeg' : 'png',
    quality: format === 'jpg' ? 90 : undefined,
    captureBeyondViewport: false,
  })
  writeFileSync(outFile, Buffer.from(shot.data, 'base64'))
  clearTimeout(killTimer)
  cleanup(0)
}
