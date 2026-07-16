export function normalizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, '').replace(/^\+/, '')
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = normalizePhone(phone)
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}

export function openWhatsApp(phone: string, message: string): void {
  const url = buildWhatsAppUrl(phone, message)
  window.open(url, '_blank', 'noopener,noreferrer')
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export type WhatsAppApiStatus =
  | 'idle'
  | 'initializing'
  | 'qr'
  | 'authenticated'
  | 'ready'
  | 'disconnected'
  | 'error'

export interface WhatsAppApiState {
  status: WhatsAppApiStatus
  connected: boolean
  qr: string | null
  phone: string | null
  error: string | null
  limits?: {
    minIntervalSeconds: number
    maxPerHour: number
    sentLastHour: number
  }
  message?: string
}

const API_BASE = '/api'

export async function fetchWhatsAppStatus(): Promise<WhatsAppApiState> {
  const res = await fetch(`${API_BASE}/whatsapp/status`)
  if (!res.ok) throw new Error('API WhatsApp indisponible — lancez npm run api')
  return (await res.json()) as WhatsAppApiState
}

export async function connectWhatsApp(): Promise<WhatsAppApiState> {
  const res = await fetch(`${API_BASE}/whatsapp/connect`, { method: 'POST' })
  const data = (await res.json()) as WhatsAppApiState
  if (!res.ok) throw new Error(data.message || data.error || 'Connexion échouée')
  return data
}

export async function logoutWhatsApp(): Promise<WhatsAppApiState> {
  const res = await fetch(`${API_BASE}/whatsapp/logout`, { method: 'POST' })
  return (await res.json()) as WhatsAppApiState
}

export async function sendWhatsAppApi(
  phone: string,
  message: string,
): Promise<{ ok: boolean; error?: string; id?: string | null }> {
  const res = await fetch(`${API_BASE}/whatsapp/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: normalizePhone(phone), message }),
  })
  const data = (await res.json()) as {
    ok?: boolean
    error?: string
    id?: string | null
  }
  if (!res.ok || !data.ok) {
    return { ok: false, error: data.error || `Erreur HTTP ${res.status}` }
  }
  return { ok: true, id: data.id }
}

/** Envoie via API si connectée ; sinon ouvre wa.me (sauf si preferApi strict). */
export async function sendOrOpenWhatsApp(
  phone: string,
  message: string,
  preferApi: boolean,
): Promise<'api' | 'link'> {
  if (preferApi) {
    const state = await fetchWhatsAppStatus()
    if (!state.connected) {
      throw new Error(
        'WhatsApp non connecté. Allez dans Config → Connecter mon WhatsApp (QR).',
      )
    }
    const result = await sendWhatsAppApi(phone, message)
    if (!result.ok) throw new Error(result.error || 'Envoi API échoué')
    return 'api'
  }
  openWhatsApp(phone, message)
  return 'link'
}
