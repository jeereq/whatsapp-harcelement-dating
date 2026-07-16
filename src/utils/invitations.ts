import type { Invitation, InvitationSharePayload } from '../types'

export function toSharePayload(inv: Invitation): InvitationSharePayload {
  return {
    id: inv.id,
    destinatairePrenom: inv.destinatairePrenom,
    titre: inv.titre,
    message: inv.message,
    lieu: inv.lieu,
    dateProposee: inv.dateProposee,
    createurPrenom: inv.createurPrenom,
    createurTelephone: inv.createurTelephone,
    difficulty: inv.difficulty ?? 'normal',
  }
}

export function encodeInvitationPayload(payload: InvitationSharePayload): string {
  const json = JSON.stringify(payload)
  const bytes = new TextEncoder().encode(json)
  let binary = ''
  bytes.forEach((b) => {
    binary += String.fromCharCode(b)
  })
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeInvitationPayload(token: string): InvitationSharePayload | null {
  try {
    const padded = token.replace(/-/g, '+').replace(/_/g, '/')
    const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4))
    const binary = atob(padded + pad)
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
    const json = new TextDecoder().decode(bytes)
    const data = JSON.parse(json) as InvitationSharePayload
    if (!data.id || !data.titre || !data.createurPrenom) return null
    return data
  } catch {
    return null
  }
}

export function buildInvitationUrl(payload: InvitationSharePayload, origin = window.location.origin): string {
  const token = encodeInvitationPayload(payload)
  return `${origin}${window.location.pathname}#/invite/${token}`
}

export function parseInviteHash(hash: string): string | null {
  const match = hash.match(/^#\/invite\/([A-Za-z0-9_-]+)/)
  return match?.[1] ?? null
}

export function formatInviteDate(iso: string): string {
  if (!iso) return 'À convenir'
  const d = new Date(iso)
  if (Number.isNaN(+d)) return iso
  return d.toLocaleString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })
}
