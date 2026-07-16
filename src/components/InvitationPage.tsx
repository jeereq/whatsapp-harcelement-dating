import { useCallback, useMemo, useRef, useState } from 'react'
import { Heart, MessageCircle, Sparkles, Trophy, X, Zap } from 'lucide-react'
import type { GameDifficulty, InvitationSharePayload } from '../types'
import { formatInviteDate } from '../utils/invitations'
import { buildWhatsAppUrl, normalizePhone } from '../utils/whatsapp'

interface Props {
  invitation: InvitationSharePayload
  onRespond?: (status: 'accepted' | 'declined') => void
}

const TAUNTS = [
  'Attrape le bouton pour accepter…',
  'Trop lent(e) ! Réessaie…',
  'Presque… encore un effort !',
  'Il est plus rapide que toi 😈',
  'Ok, tu es déterminé(e) 😏',
  'Tu crois vraiment y arriver ?',
  'Raté encore ! Focus…',
  'Le bouton se moque de toi',
  'Allez, un dernier essai…',
  'Légendaire si tu l’attrapes maintenant',
]

const DIFFICULTY_CONFIG: Record<
  GameDifficulty,
  { label: string; fleeMs: number; proximity: number; arenaH: number; pityAfter: number }
> = {
  facile: { label: 'Facile', fleeMs: 180, proximity: 55, arenaH: 180, pityAfter: 4 },
  normal: { label: 'Normal', fleeMs: 110, proximity: 75, arenaH: 220, pityAfter: 8 },
  hard: { label: 'Hard', fleeMs: 70, proximity: 100, arenaH: 260, pityAfter: 14 },
}

export function InvitationPage({ invitation, onRespond }: Props) {
  const difficulty = invitation.difficulty ?? 'normal'
  const cfg = DIFFICULTY_CONFIG[difficulty]
  const arenaRef = useRef<HTMLDivElement>(null)
  const lastFleeRef = useRef(0)
  const [pos, setPos] = useState({ x: 48, y: 36 })
  const [result, setResult] = useState<'accepted' | 'declined' | null>(null)
  const [dodgeCount, setDodgeCount] = useState(0)
  const [taunt, setTaunt] = useState(TAUNTS[0])
  const [shake, setShake] = useState(false)
  const [btnScale, setBtnScale] = useState(1)
  const [comboFlash, setComboFlash] = useState(false)

  const bestScoreKey = useMemo(
    () => `invite-best-dodges-${invitation.id}`,
    [invitation.id],
  )

  const flee = useCallback(() => {
    const arena = arenaRef.current
    if (!arena) return
    const now = Date.now()
    // Mode « pitié » après plusieurs échecs : un peu plus lent pour rester fun
    const pity = dodgeCount >= cfg.pityAfter
    const minGap = pity ? cfg.fleeMs + 80 : cfg.fleeMs
    if (now - lastFleeRef.current < minGap) return
    lastFleeRef.current = now

    const rect = arena.getBoundingClientRect()
    const btnW = 132 * (pity ? 1.05 : btnScale)
    const btnH = 46
    const pad = 8
    const maxX = Math.max(pad, rect.width - btnW - pad)
    const maxY = Math.max(pad, rect.height - btnH - pad)

    // Sauter loin de la position actuelle
    let nx = pad + Math.random() * maxX
    let ny = pad + Math.random() * maxY
    let tries = 0
    while (Math.hypot(nx - pos.x, ny - pos.y) < rect.width * 0.25 && tries < 8) {
      nx = pad + Math.random() * maxX
      ny = pad + Math.random() * maxY
      tries++
    }

    setPos({ x: nx, y: ny })
    setShake(true)
    window.setTimeout(() => setShake(false), 180)
    setComboFlash(true)
    window.setTimeout(() => setComboFlash(false), 250)

    setDodgeCount((n) => {
      const next = n + 1
      setTaunt(TAUNTS[Math.min(next, TAUNTS.length - 1)] ?? TAUNTS[0])
      // Hard : le bouton rétrécit un peu ; facile : grossit après pitié
      if (difficulty === 'hard' && next >= 5) setBtnScale(0.88)
      if (pity) setBtnScale(1.12)
      return next
    })
  }, [btnScale, cfg.fleeMs, cfg.pityAfter, difficulty, dodgeCount, pos.x, pos.y])

  function handleAccept() {
    try {
      const prev = Number(localStorage.getItem(bestScoreKey) || '0')
      if (dodgeCount > prev) localStorage.setItem(bestScoreKey, String(dodgeCount))
    } catch {
      // ignore
    }
    setResult('accepted')
    onRespond?.('accepted')
  }

  function handleDecline() {
    setResult('declined')
    onRespond?.('declined')
  }

  function replyWhatsApp(accepted: boolean) {
    const phone = normalizePhone(invitation.createurTelephone)
    if (!phone) return
    const scoreBit =
      accepted && dodgeCount > 0 ? ` (attrapé après ${dodgeCount} esquive${dodgeCount > 1 ? 's' : ''} !)` : ''
    const text = accepted
      ? `Salut ${invitation.createurPrenom} ! J’accepte ton invitation « ${invitation.titre} »${scoreBit} 😊`
      : `Salut ${invitation.createurPrenom}, merci pour l’invitation « ${invitation.titre} », je dois décliner cette fois. À bientôt !`
    window.open(buildWhatsAppUrl(phone, text), '_blank', 'noopener,noreferrer')
  }

  if (result) {
    const ok = result === 'accepted'
    return (
      <div className="page-shell flex items-center justify-center px-4">
        <div className="card w-full max-w-md rounded-3xl p-8 text-center">
          <div
            className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${
              ok ? 'bg-brand-100 text-brand-700' : 'bg-brand-50 text-muted'
            }`}
          >
            {ok ? <Heart className="h-7 w-7" /> : <X className="h-7 w-7" />}
          </div>
          <h1 className="text-2xl font-semibold text-ink">
            {ok ? 'Invitation acceptée !' : 'Invitation déclinée'}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {ok
              ? `Bravo — tu as chopé le bouton après ${dodgeCount} esquive${dodgeCount > 1 ? 's' : ''}. ${invitation.createurPrenom} sera ravi(e) !`
              : `Pas de souci. Tu peux prévenir ${invitation.createurPrenom} poliment sur WhatsApp.`}
          </p>
          {ok && dodgeCount >= 8 && (
            <p className="badge-warn mt-2 inline-flex items-center gap-1.5">
              <Trophy className="h-3.5 w-3.5" />
              Perf légendaire
            </p>
          )}
          {invitation.createurTelephone && (
            <button
              type="button"
              onClick={() => replyWhatsApp(ok)}
              className="btn-wa mt-6 px-4 py-2.5"
            >
              <MessageCircle className="h-4 w-4" />
              Répondre sur WhatsApp
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="page-shell flex items-center justify-center px-4 py-10">
      <div className="card w-full max-w-lg overflow-hidden rounded-3xl">
        <div className="invite-header px-6 py-5">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-white/80">
              <Sparkles className="h-3.5 w-3.5" />
              Invitation
            </p>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
              <Zap className="h-3 w-3" />
              {cfg.label}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold">{invitation.titre}</h1>
          <p className="mt-1 text-sm text-white/90">
            De {invitation.createurPrenom}
            {invitation.destinatairePrenom
              ? ` pour ${invitation.destinatairePrenom}`
              : ''}
          </p>
        </div>

        <div className="space-y-4 px-6 py-5">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink/80">
            {invitation.message}
          </p>
          <div className="grid gap-2 rounded-2xl bg-brand-50 p-3 text-sm text-muted sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase text-brand-400">Quand</p>
              <p>{formatInviteDate(invitation.dateProposee)}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-brand-400">Où</p>
              <p>{invitation.lieu || 'À convenir'}</p>
            </div>
          </div>

          <p
            className={`text-center text-sm font-medium text-brand-700 transition ${
              comboFlash ? 'scale-105' : ''
            }`}
          >
            {taunt}
          </p>
          <p className="text-center text-[11px] text-muted">
            Mini-jeu : attrape <strong className="text-ink">Accepter</strong>.{' '}
            <strong className="text-ink">Refuser</strong> reste toujours accessible en bas.
          </p>

          <div
            ref={arenaRef}
            onPointerMove={(e) => {
              const arena = arenaRef.current
              if (!arena) return
              const rect = arena.getBoundingClientRect()
              const bx = rect.left + pos.x + 66
              const by = rect.top + pos.y + 23
              const dist = Math.hypot(e.clientX - bx, e.clientY - by)
              const range = dodgeCount >= cfg.pityAfter ? cfg.proximity * 0.75 : cfg.proximity
              if (dist < range) flee()
            }}
            className={`invite-arena relative overflow-hidden rounded-2xl ${
              shake ? 'animate-pulse' : ''
            }`}
            style={{ height: cfg.arenaH }}
          >
            <div className="pointer-events-none absolute inset-x-0 top-2 text-center text-[10px] uppercase tracking-wide text-brand-300">
              Zone de chasse
            </div>
            <button
              type="button"
              onMouseEnter={flee}
              onFocus={flee}
              onClick={handleAccept}
              style={{
                left: pos.x,
                top: pos.y,
                transform: `scale(${btnScale})`,
              }}
              className="absolute z-10 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/25 transition-all duration-100 will-change-transform hover:bg-brand-700"
            >
              Accepter
            </button>
          </div>

          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>
              Esquives : <strong className="text-brand-700">{dodgeCount}</strong>
            </span>
            <span>
              Mode {cfg.label}
              {dodgeCount >= cfg.pityAfter ? ' · bonus pitié activé' : ''}
            </span>
          </div>

          <button
            type="button"
            onClick={handleDecline}
            className="btn-ghost w-full py-3"
          >
            Refuser
          </button>
        </div>
      </div>
    </div>
  )
}
