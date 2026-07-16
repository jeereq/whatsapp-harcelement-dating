import { useMemo, useState } from 'react'
import { Copy, MessageCircle, RefreshCw, Sparkles, Wand2 } from 'lucide-react'
import type { AppConfig, Contact, MessageTone, TemplateCategory } from '../types'
import { CATEGORY_LABELS, TONE_LABELS } from '../types'
import { generateMessage } from '../utils/ai'
import { MESSAGE_TEMPLATES, fillTemplate } from '../utils/templates'
import { copyToClipboard, sendOrOpenWhatsApp } from '../utils/whatsapp'

interface Props {
  contacts: Contact[]
  config: AppConfig
}

export function MessageGenerator({ contacts, config }: Props) {
  const activeContacts = contacts.filter((c) => c.statut === 'actif' || c.statut === 'en_attente')
  const [contactId, setContactId] = useState(activeContacts[0]?.id ?? '')
  const [categorie, setCategorie] = useState<TemplateCategory>('premier_message')
  const [ton, setTon] = useState<MessageTone>(config.styleDefaut)
  const [mode, setMode] = useState<'template' | 'ia'>('template')
  const [templateId, setTemplateId] = useState(MESSAGE_TEMPLATES[0].id)
  const [instruction, setInstruction] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [autoSend, setAutoSend] = useState(true)
  const [sentHint, setSentHint] = useState('')

  const contact = useMemo(
    () => contacts.find((c) => c.id === contactId),
    [contacts, contactId],
  )

  const filteredTemplates = useMemo(
    () =>
      MESSAGE_TEMPLATES.filter(
        (t) => t.categorie === categorie && (!ton || t.ton === ton),
      ),
    [categorie, ton],
  )

  async function handleGenerate() {
    if (!contact) {
      setError('Sélectionnez un contact.')
      return
    }
    if (!contact.telephone.trim()) {
      setError('Ce contact n’a pas de numéro de téléphone.')
      return
    }
    setError('')
    setSentHint('')
    setLoading(true)
    try {
      let text = ''
      if (mode === 'template') {
        const tpl =
          MESSAGE_TEMPLATES.find((t) => t.id === templateId) ??
          filteredTemplates[0] ??
          MESSAGE_TEMPLATES[0]
        text = fillTemplate(tpl.contenu, contact, config.prenomUtilisateur)
      } else {
        text = await generateMessage({
          contact,
          categorie,
          ton,
          config,
          extraInstruction: instruction,
        })
      }
      setMessage(text)
      if (autoSend && text.trim()) {
        const mode = await sendOrOpenWhatsApp(
          contact.telephone,
          text,
          config.sendMode === 'api',
        )
        setSentHint(
          mode === 'api'
            ? `Message envoyé automatiquement à ${contact.prenom} depuis votre WhatsApp.`
            : `WhatsApp ouvert pour ${contact.prenom} — appuyez sur Entrée pour envoyer.`,
        )
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de génération')
    } finally {
      setLoading(false)
    }
  }

  async function handleCopy() {
    if (!message) return
    const ok = await copyToClipboard(message)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Générateur de messages</h2>
        <p className="text-sm text-slate-500">
          Templates dynamiques ou génération IA — envoi WhatsApp juste après génération.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-line bg-white p-4 shadow-sm">
          <div className="flex gap-2 rounded-xl bg-slate-100 p-1">
            <ModeButton active={mode === 'template'} onClick={() => setMode('template')}>
              <Wand2 className="h-4 w-4" />
              Templates
            </ModeButton>
            <ModeButton active={mode === 'ia'} onClick={() => setMode('ia')}>
              <Sparkles className="h-4 w-4" />
              IA
            </ModeButton>
          </div>

          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-700">Contact</span>
            <select
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className="input"
            >
              <option value="">— Choisir —</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.prenom} {c.nom} ({c.telephone})
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Catégorie</span>
              <select
                value={categorie}
                onChange={(e) => setCategorie(e.target.value as TemplateCategory)}
                className="input"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Ton</span>
              <select
                value={ton}
                onChange={(e) => setTon(e.target.value as MessageTone)}
                className="input"
              >
                {Object.entries(TONE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {mode === 'template' ? (
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Template</span>
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="input"
              >
                {(filteredTemplates.length
                  ? filteredTemplates
                  : MESSAGE_TEMPLATES.filter((t) => t.categorie === categorie)
                ).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.titre} ({TONE_LABELS[t.ton]})
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">
                Instruction supplémentaire (optionnel)
              </span>
              <textarea
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                rows={3}
                placeholder="Ex: mentionner un café près de République"
                className="input"
              />
              {config.apiProvider === 'none' && (
                <p className="text-xs text-warn-700">
                  Aucune clé API configurée : un template intelligent sera utilisé.
                </p>
              )}
            </label>
          )}

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-brand-100 bg-brand-50/60 px-3 py-2.5 text-sm">
            <input
              type="checkbox"
              checked={autoSend}
              onChange={(e) => setAutoSend(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <span>
              <span className="font-medium text-brand-900">
                Envoyer après génération
              </span>
              <span className="mt-0.5 block text-xs text-brand-800/70">
                Envoie via l’API (votre numéro) si connecté, sinon ouvre wa.me.
              </span>
            </span>
          </label>

          <button
            type="button"
            onClick={() => void handleGenerate()}
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {autoSend ? (
              <MessageCircle className={`h-4 w-4 ${loading ? 'animate-pulse' : ''}`} />
            ) : (
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            )}
            {loading
              ? 'Génération…'
              : autoSend
                ? 'Générer & envoyer sur WhatsApp'
                : 'Générer le message'}
          </button>
          {error && <p className="text-sm text-red-600">{error}</p>}
          {sentHint && !error && (
            <p className="text-sm text-brand-700">{sentHint}</p>
          )}
        </div>

        <div className="flex flex-col rounded-2xl border border-line bg-white p-4 shadow-sm">
          <h3 className="mb-2 font-medium text-slate-900">Aperçu</h3>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={10}
            placeholder="Le message généré apparaîtra ici. Vous pouvez l’éditer."
            className="input min-h-[200px] flex-1 resize-y"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              disabled={!message}
              className="inline-flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Copy className="h-4 w-4" />
              {copied ? 'Copié !' : 'Copier'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!contact || !message) return
                void sendOrOpenWhatsApp(
                  contact.telephone,
                  message,
                  config.sendMode === 'api',
                ).catch((err) =>
                  setError(err instanceof Error ? err.message : 'Envoi impossible'),
                )
              }}
              disabled={!message || !contact}
              className="inline-flex items-center gap-2 rounded-xl bg-wa px-3 py-2 text-sm font-medium text-white hover:bg-wa-hover disabled:opacity-50"
            >
              <MessageCircle className="h-4 w-4" />
              {config.sendMode === 'api' ? 'Envoyer via API' : 'Ouvrir WhatsApp'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
        active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
      }`}
    >
      {children}
    </button>
  )
}
