import { useEffect, useState } from 'react'
import { Link2, QrCode, Save, Shield, Smartphone, Unplug, Wifi } from 'lucide-react'
import type { AppConfig, ApiProvider, MessageTone, SendMode } from '../types'
import { TONE_LABELS } from '../types'
import {
  connectWhatsApp,
  fetchWhatsAppStatus,
  logoutWhatsApp,
  type WhatsAppApiState,
} from '../utils/whatsapp'

interface Props {
  config: AppConfig
  onChange: (config: AppConfig) => void
}

export function ConfigPanel({ config, onChange }: Props) {
  const [wa, setWa] = useState<WhatsAppApiState | null>(null)
  const [waBusy, setWaBusy] = useState(false)
  const [waError, setWaError] = useState('')

  function update<K extends keyof AppConfig>(key: K, value: AppConfig[K]) {
    onChange({ ...config, [key]: value })
  }

  async function refreshStatus() {
    try {
      const state = await fetchWhatsAppStatus()
      setWa(state)
      setWaError('')
    } catch (err) {
      setWa(null)
      setWaError(
        err instanceof Error
          ? err.message
          : 'API indisponible — lancez npm run api dans un terminal',
      )
    }
  }

  useEffect(() => {
    void refreshStatus()
    const id = window.setInterval(() => void refreshStatus(), 3000)
    return () => window.clearInterval(id)
  }, [])

  async function handleConnect() {
    setWaBusy(true)
    setWaError('')
    try {
      const state = await connectWhatsApp()
      setWa(state)
    } catch (err) {
      setWaError(err instanceof Error ? err.message : 'Connexion impossible')
    } finally {
      setWaBusy(false)
    }
  }

  async function handleLogout() {
    setWaBusy(true)
    try {
      const state = await logoutWhatsApp()
      setWa(state)
    } catch (err) {
      setWaError(err instanceof Error ? err.message : 'Déconnexion impossible')
    } finally {
      setWaBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Configuration</h2>
        <p className="text-sm text-slate-500">
          Profil, envoi WhatsApp via votre numéro, et clés IA.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-line bg-white p-4 shadow-sm">
          <h3 className="font-medium text-slate-900">Profil</h3>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-700">Votre prénom</span>
            <input
              value={config.prenomUtilisateur}
              onChange={(e) => update('prenomUtilisateur', e.target.value)}
              className="input"
              placeholder="Alex"
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-700">Votre téléphone (pour les réponses)</span>
            <input
              value={config.telephoneUtilisateur}
              onChange={(e) => update('telephoneUtilisateur', e.target.value)}
              className="input"
              placeholder="+33612345678"
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-700">Style de communication par défaut</span>
            <select
              value={config.styleDefaut}
              onChange={(e) => update('styleDefaut', e.target.value as MessageTone)}
              className="input"
            >
              {Object.entries(TONE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </section>

        <section className="space-y-4 rounded-2xl border border-line bg-white p-4 shadow-sm">
          <h3 className="font-medium text-slate-900">Fenêtre d’envoi</h3>
          <p className="text-xs text-slate-500">
            Les messages planifiés hors de cette plage seront automatiquement décalés.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Début (h)</span>
              <input
                type="number"
                min={0}
                max={23}
                value={config.heureDebut}
                onChange={(e) => update('heureDebut', Number(e.target.value))}
                className="input"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Fin (h)</span>
              <input
                type="number"
                min={1}
                max={24}
                value={config.heureFin}
                onChange={(e) => update('heureFin', Number(e.target.value))}
                className="input"
              />
            </label>
          </div>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-700">Mode d’envoi</span>
            <select
              value={config.sendMode}
              onChange={(e) => update('sendMode', e.target.value as SendMode)}
              className="input"
            >
              <option value="api">API auto (votre numéro WhatsApp)</option>
              <option value="link">Lien wa.me (manuel)</option>
            </select>
          </label>
        </section>

        <section className="space-y-4 rounded-2xl border border-brand-100 bg-white p-4 shadow-sm lg:col-span-2">
          <h3 className="flex items-center gap-2 font-medium text-slate-900">
            <Smartphone className="h-4 w-4 text-brand-600" />
            Connexion WhatsApp (votre numéro)
          </h3>
          <p className="text-xs text-slate-500">
            Lancez <code className="rounded bg-slate-100 px-1">npm run api</code>, puis
            scannez le QR avec WhatsApp → Appareils connectés. L’envoi partira depuis votre
            compte. Respectez le consentement et les limites anti-ban (4s entre envois, 30/h).
          </p>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <StatusPill wa={wa} offline={Boolean(waError && !wa)} />
            {wa?.phone && (
              <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-800">
                {wa.phone}
              </span>
            )}
            {wa?.limits && (
              <span className="text-xs text-slate-500">
                {wa.limits.sentLastHour}/{wa.limits.maxPerHour} envoyés (dernière heure)
              </span>
            )}
          </div>

          {waError && (
            <p className="rounded-xl bg-warn-50 px-3 py-2 text-sm text-warn-700">{waError}</p>
          )}

          {wa?.status === 'qr' && wa.qr && (
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <img
                src={wa.qr}
                alt="QR WhatsApp"
                className="h-[200px] w-[200px] rounded-xl border border-line bg-white p-2"
              />
              <div className="text-sm text-slate-600">
                <p className="flex items-center gap-2 font-medium text-slate-800">
                  <QrCode className="h-4 w-4" />
                  Scannez ce QR
                </p>
                <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs">
                  <li>Ouvrez WhatsApp sur votre téléphone</li>
                  <li>Réglages → Appareils connectés → Connecter</li>
                  <li>Scannez le code affiché ici</li>
                </ol>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={waBusy || wa?.connected}
              onClick={() => void handleConnect()}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              <Wifi className="h-4 w-4" />
              {waBusy ? 'Connexion…' : 'Connecter mon WhatsApp'}
            </button>
            <button
              type="button"
              disabled={waBusy}
              onClick={() => void refreshStatus()}
              className="inline-flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              <Link2 className="h-4 w-4" />
              Rafraîchir
            </button>
            <button
              type="button"
              disabled={waBusy || (!wa?.connected && wa?.status === 'idle')}
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-2 rounded-xl border border-danger-50 px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <Unplug className="h-4 w-4" />
              Déconnecter
            </button>
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-line bg-white p-4 shadow-sm lg:col-span-2">
          <h3 className="flex items-center gap-2 font-medium text-slate-900">
            <Shield className="h-4 w-4 text-brand-600" />
            Clés API IA (optionnel)
          </h3>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-700">Fournisseur</span>
            <select
              value={config.apiProvider}
              onChange={(e) => update('apiProvider', e.target.value as ApiProvider)}
              className="input max-w-md"
            >
              <option value="none">Aucun (templates uniquement)</option>
              <option value="openai">OpenAI</option>
              <option value="gemini">Google Gemini</option>
            </select>
          </label>
          {config.apiProvider === 'openai' && (
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Clé API OpenAI</span>
              <input
                type="password"
                value={config.openaiApiKey}
                onChange={(e) => update('openaiApiKey', e.target.value)}
                className="input"
                placeholder="sk-..."
                autoComplete="off"
              />
            </label>
          )}
          {config.apiProvider === 'gemini' && (
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Clé API Gemini</span>
              <input
                type="password"
                value={config.geminiApiKey}
                onChange={(e) => update('geminiApiKey', e.target.value)}
                className="input"
                placeholder="AIza..."
                autoComplete="off"
              />
            </label>
          )}
          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            Les clés IA restent dans votre navigateur. La session WhatsApp reste sur votre
            machine (dossier serveur local).
          </div>
          <p className="inline-flex items-center gap-2 text-sm text-brand-700">
            <Save className="h-4 w-4" />
            Sauvegarde automatique activée
          </p>
        </section>
      </div>
    </div>
  )
}

function StatusPill({
  wa,
  offline,
}: {
  wa: WhatsAppApiState | null
  offline: boolean
}) {
  if (offline) {
    return (
      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
        API hors ligne
      </span>
    )
  }
  if (!wa) {
    return (
      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
        …
      </span>
    )
  }
  const map: Record<string, string> = {
    ready: 'bg-brand-50 text-brand-800',
    qr: 'bg-warn-50 text-warn-700',
    initializing: 'bg-sky-50 text-sky-800',
    authenticated: 'bg-sky-50 text-sky-800',
    disconnected: 'bg-danger-50 text-danger-600',
    error: 'bg-danger-50 text-danger-600',
    idle: 'bg-slate-100 text-slate-600',
  }
  const labels: Record<string, string> = {
    ready: 'Connecté',
    qr: 'QR à scanner',
    initializing: 'Initialisation…',
    authenticated: 'Authentifié…',
    disconnected: 'Déconnecté',
    error: 'Erreur',
    idle: 'Non démarré',
  }
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-medium ${map[wa.status] || map.idle}`}
    >
      {labels[wa.status] || wa.status}
    </span>
  )
}
