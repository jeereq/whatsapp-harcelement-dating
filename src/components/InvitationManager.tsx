import { useMemo, useState } from 'react'
import { Copy, Eye, Link2, Plus, Send, Trash2 } from 'lucide-react'
import type { AppConfig, Contact, GameDifficulty, Invitation } from '../types'
import { createId } from '../utils/storage'
import {
  buildInvitationUrl,
  formatInviteDate,
  toSharePayload,
} from '../utils/invitations'
import { copyToClipboard, sendOrOpenWhatsApp } from '../utils/whatsapp'

interface Props {
  invitations: Invitation[]
  contacts: Contact[]
  config: AppConfig
  onChange: (invitations: Invitation[]) => void
}

export function InvitationManager({
  invitations,
  contacts,
  config,
  onChange,
}: Props) {
  const [showForm, setShowForm] = useState(false)
  const [contactId, setContactId] = useState('')
  const [destinataireManuel, setDestinataireManuel] = useState('')
  const [titre, setTitre] = useState('Un café ?')
  const [message, setMessage] = useState(
    'J’aimerais vraiment te voir. Tu es partant(e) pour un petit moment ensemble ?',
  )
  const [lieu, setLieu] = useState('')
  const [dateProposee, setDateProposee] = useState('')
  const [difficulty, setDifficulty] = useState<GameDifficulty>('normal')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [sendingId, setSendingId] = useState<string | null>(null)

  const selectedContact = useMemo(
    () => contacts.find((c) => c.id === contactId),
    [contacts, contactId],
  )

  function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!config.prenomUtilisateur.trim()) {
      setError('Indiquez votre prénom dans Config avant de créer une invitation.')
      return
    }
    const prenom = selectedContact?.prenom || destinataireManuel.trim()
    if (!prenom) {
      setError('Indiquez le prénom du destinataire.')
      return
    }

    const inv: Invitation = {
      id: createId('invite'),
      contactId: selectedContact?.id,
      destinatairePrenom: prenom,
      titre: titre.trim() || 'Invitation',
      message: message.trim(),
      lieu: lieu.trim(),
      dateProposee: dateProposee
        ? new Date(dateProposee).toISOString()
        : '',
      createurPrenom: config.prenomUtilisateur.trim(),
      createurTelephone: config.telephoneUtilisateur.trim(),
      difficulty,
      status: 'pending',
      createdAt: new Date().toISOString(),
    }
    onChange([inv, ...invitations])
    setShowForm(false)
  }

  async function handleCopyLink(inv: Invitation) {
    const url = buildInvitationUrl(toSharePayload(inv))
    const ok = await copyToClipboard(url)
    if (ok) {
      setCopiedId(inv.id)
      setTimeout(() => setCopiedId(null), 1500)
    }
  }

  function preview(inv: Invitation) {
    const url = buildInvitationUrl(toSharePayload(inv))
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  async function sendInvite(inv: Invitation) {
    const contact = contacts.find((c) => c.id === inv.contactId)
    if (!contact?.telephone) {
      setError('Associez un contact avec téléphone pour envoyer via WhatsApp.')
      return
    }
    const url = buildInvitationUrl(toSharePayload(inv))
    const text = `Salut ${inv.destinatairePrenom} !\n\n${inv.message}\n\nRéponds ici (petit défi inclus 👀) :\n${url}`
    setSendingId(inv.id)
    setError('')
    try {
      await sendOrOpenWhatsApp(contact.telephone, text, config.sendMode === 'api')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Envoi impossible')
    } finally {
      setSendingId(null)
    }
  }

  function remove(id: string) {
    if (!confirm('Supprimer cette invitation ?')) return
    onChange(invitations.filter((i) => i.id !== id))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Invitations</h2>
          <p className="text-sm text-slate-500">
            Créez un lien où « Accepter » joue à cache-cache — « Refuser » reste fixe.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Nouvelle invitation
        </button>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-2xl border border-line bg-white p-4 shadow-sm"
        >
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-700">Contact (optionnel)</span>
            <select
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className="input"
            >
              <option value="">— Sans contact / manuel —</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.prenom} {c.nom}
                </option>
              ))}
            </select>
          </label>
          {!contactId && (
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Prénom du destinataire</span>
              <input
                value={destinataireManuel}
                onChange={(e) => setDestinataireManuel(e.target.value)}
                className="input"
                placeholder="Sam"
                required
              />
            </label>
          )}
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-700">Titre</span>
            <input
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              className="input"
              required
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-700">Message</span>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              className="input"
              required
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Date proposée</span>
              <input
                type="datetime-local"
                value={dateProposee}
                onChange={(e) => setDateProposee(e.target.value)}
                className="input"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Lieu</span>
              <input
                value={lieu}
                onChange={(e) => setLieu(e.target.value)}
                className="input"
                placeholder="Café des Arts…"
              />
            </label>
          </div>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-700">Difficulté du mini-jeu (Accepter)</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as GameDifficulty)}
              className="input"
            >
              <option value="facile">Facile — esquives lentes</option>
              <option value="normal">Normal — bon défi</option>
              <option value="hard">Hard — bouton nerveux</option>
            </select>
            <span className="text-xs text-slate-400">
              Refuser reste toujours fixe et accessible.
            </span>
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl px-4 py-2 text-sm text-slate-600 hover:bg-slate-100"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              Créer le lien
            </button>
          </div>
        </form>
      )}

      <ul className="space-y-3">
        {invitations.length === 0 ? (
          <li className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-sm text-slate-500">
            Aucune invitation. Créez-en une pour générer un lien jouable.
          </li>
        ) : (
          invitations.map((inv) => (
            <li
              key={inv.id}
              className="rounded-2xl border border-line bg-white p-4 shadow-sm"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-medium text-slate-900">{inv.titre}</h3>
                    <StatusBadge status={inv.status} />
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    Pour {inv.destinatairePrenom}
                    {inv.lieu ? ` · ${inv.lieu}` : ''}
                    {inv.dateProposee
                      ? ` · ${formatInviteDate(inv.dateProposee)}`
                      : ''}
                    {' · '}
                    {(inv.difficulty ?? 'normal').toUpperCase()}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-400">{inv.message}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyLink(inv)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedId === inv.id ? 'Copié !' : 'Copier le lien'}
                  </button>
                  <button
                    type="button"
                    onClick={() => preview(inv)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Aperçu
                  </button>
                  <button
                    type="button"
                    disabled={sendingId === inv.id || !inv.contactId}
                    onClick={() => void sendInvite(inv)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-wa px-3 py-2 text-xs font-medium text-white hover:bg-wa-hover disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {sendingId === inv.id ? 'Envoi…' : 'WhatsApp'}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(inv.id)}
                    className="rounded-xl border border-danger-50 p-2 text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="mt-3 flex items-center gap-1.5 truncate text-[11px] text-slate-400">
                <Link2 className="h-3 w-3 shrink-0" />
                {buildInvitationUrl(toSharePayload(inv))}
              </p>
            </li>
          ))
        )}
      </ul>
    </div>
  )
}

function StatusBadge({ status }: { status: Invitation['status'] }) {
  const map = {
    pending: 'bg-warn-50 text-warn-700',
    accepted: 'bg-brand-50 text-brand-700',
    declined: 'bg-brand-50/60 text-muted',
  }
  const labels = {
    pending: 'En attente',
    accepted: 'Acceptée',
    declined: 'Déclinée',
  }
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${map[status]}`}>
      {labels[status]}
    </span>
  )
}
