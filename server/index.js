import express from 'express'
import cors from 'cors'
import qrcode from 'qrcode'
import pkg from 'whatsapp-web.js'
import path from 'path'
import { fileURLToPath } from 'url'

const { Client, LocalAuth } = pkg

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.WHATSAPP_API_PORT || 3001)

const app = express()
app.use(cors({ origin: true }))
app.use(express.json({ limit: '100kb' }))

/** @type {'idle' | 'initializing' | 'qr' | 'authenticated' | 'ready' | 'disconnected' | 'error'} */
let status = 'idle'
/** @type {string | null} */
let qrDataUrl = null
/** @type {string | null} */
let connectedPhone = null
/** @type {string | null} */
let lastError = null
/** @type {import('whatsapp-web.js').Client | null} */
let client = null

const sendTimestamps = []
const MIN_INTERVAL_MS = 4000
const MAX_PER_HOUR = 30

function normalizePhone(phone) {
  return String(phone || '')
    .replace(/[^\d+]/g, '')
    .replace(/^\+/, '')
}

function checkRateLimit() {
  const now = Date.now()
  while (sendTimestamps.length && now - sendTimestamps[0] > 60 * 60 * 1000) {
    sendTimestamps.shift()
  }
  if (sendTimestamps.length >= MAX_PER_HOUR) {
    return `Limite atteinte : max ${MAX_PER_HOUR} messages / heure.`
  }
  const last = sendTimestamps[sendTimestamps.length - 1]
  if (last && now - last < MIN_INTERVAL_MS) {
    const wait = Math.ceil((MIN_INTERVAL_MS - (now - last)) / 1000)
    return `Patientez ${wait}s entre deux envois (anti-ban).`
  }
  return null
}

function getPublicState() {
  return {
    status,
    connected: status === 'ready',
    qr: status === 'qr' ? qrDataUrl : null,
    phone: connectedPhone,
    error: lastError,
    limits: {
      minIntervalSeconds: MIN_INTERVAL_MS / 1000,
      maxPerHour: MAX_PER_HOUR,
      sentLastHour: sendTimestamps.filter((t) => Date.now() - t < 60 * 60 * 1000)
        .length,
    },
  }
}

async function ensureClient() {
  if (client) return client

  status = 'initializing'
  lastError = null
  qrDataUrl = null

  client = new Client({
    authStrategy: new LocalAuth({
      dataPath: path.join(__dirname, '.wwebjs_auth'),
    }),
    puppeteer: {
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    },
  })

  client.on('qr', async (qr) => {
    try {
      qrDataUrl = await qrcode.toDataURL(qr, { margin: 1, width: 280 })
      status = 'qr'
      console.log('[whatsapp] QR code prêt — scannez depuis Config')
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err)
      status = 'error'
    }
  })

  client.on('authenticated', () => {
    status = 'authenticated'
    qrDataUrl = null
    console.log('[whatsapp] Authentifié')
  })

  client.on('ready', async () => {
    status = 'ready'
    qrDataUrl = null
    try {
      const wid = client.info?.wid?.user
      connectedPhone = wid ? `+${wid}` : null
    } catch {
      connectedPhone = null
    }
    console.log('[whatsapp] Prêt', connectedPhone || '')
  })

  client.on('auth_failure', (msg) => {
    lastError = `Échec auth: ${msg}`
    status = 'error'
    console.error('[whatsapp]', lastError)
  })

  client.on('disconnected', (reason) => {
    status = 'disconnected'
    connectedPhone = null
    qrDataUrl = null
    client = null
    console.log('[whatsapp] Déconnecté:', reason)
  })

  await client.initialize()
  return client
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'whatsapp-send-api' })
})

app.get('/api/whatsapp/status', (_req, res) => {
  res.json(getPublicState())
})

app.post('/api/whatsapp/connect', async (_req, res) => {
  try {
    await ensureClient()
    res.json(getPublicState())
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err)
    status = 'error'
    res.status(500).json({ ...getPublicState(), message: lastError })
  }
})

app.post('/api/whatsapp/logout', async (_req, res) => {
  try {
    if (client) {
      await client.logout().catch(() => {})
      await client.destroy().catch(() => {})
    }
  } catch {
    // ignore
  }
  client = null
  status = 'idle'
  qrDataUrl = null
  connectedPhone = null
  lastError = null
  res.json(getPublicState())
})

app.post('/api/whatsapp/send', async (req, res) => {
  const phone = normalizePhone(req.body?.phone)
  const message = String(req.body?.message || '').trim()

  if (!phone || phone.length < 8) {
    return res.status(400).json({ ok: false, error: 'Numéro invalide' })
  }
  if (!message) {
    return res.status(400).json({ ok: false, error: 'Message vide' })
  }
  if (status !== 'ready' || !client) {
    return res.status(503).json({
      ok: false,
      error: 'WhatsApp non connecté. Scannez le QR dans Configuration.',
      state: getPublicState(),
    })
  }

  const rateError = checkRateLimit()
  if (rateError) {
    return res.status(429).json({ ok: false, error: rateError })
  }

  try {
    const chatId = `${phone}@c.us`
    const numberId = await client.getNumberId(phone)
    if (!numberId) {
      return res.status(404).json({
        ok: false,
        error: `Le numéro +${phone} n’est pas inscrit sur WhatsApp.`,
      })
    }

    const result = await client.sendMessage(numberId._serialized || chatId, message)
    sendTimestamps.push(Date.now())

    res.json({
      ok: true,
      id: result?.id?._serialized || null,
      to: phone,
      from: connectedPhone,
      state: getPublicState(),
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[whatsapp] send error:', msg)
    res.status(500).json({ ok: false, error: msg })
  }
})

app.listen(PORT, () => {
  console.log(`API WhatsApp sur http://localhost:${PORT}`)
  console.log('POST /api/whatsapp/connect  → démarrer + QR')
  console.log('GET  /api/whatsapp/status   → état')
  console.log('POST /api/whatsapp/send     → { phone, message }')
})
