import { useMemo, useRef, useState } from 'react'
import { Pencil, Plus, Trash2, Upload, X } from 'lucide-react'
import type { Contact, ContactStatus } from '../types'
import { CONTACT_STATUS_LABELS } from '../types'
import { createId, parseContactsCsv } from '../utils/storage'

interface Props {
  contacts: Contact[]
  onChange: (contacts: Contact[]) => void
}

const emptyForm = {
  prenom: '',
  nom: '',
  telephone: '',
  contexte: '',
  interets: '',
  notes: '',
  niveauInteret: 3,
  statut: 'actif' as ContactStatus,
}

export function ContactManager({ contacts, onChange }: Props) {
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [filter, setFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(() => {
    const q = filter.toLowerCase().trim()
    if (!q) return contacts
    return contacts.filter(
      (c) =>
        c.prenom.toLowerCase().includes(q) ||
        c.nom.toLowerCase().includes(q) ||
        c.telephone.includes(q) ||
        c.contexte.toLowerCase().includes(q),
    )
  }, [contacts, filter])

  function resetForm() {
    setForm(emptyForm)
    setEditingId(null)
    setShowForm(false)
  }

  function startEdit(contact: Contact) {
    setEditingId(contact.id)
    setForm({
      prenom: contact.prenom,
      nom: contact.nom,
      telephone: contact.telephone,
      contexte: contact.contexte,
      interets: contact.interets.join(', '),
      notes: contact.notes,
      niveauInteret: contact.niveauInteret,
      statut: contact.statut,
    })
    setShowForm(true)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.prenom.trim() || !form.telephone.trim()) return

    const payload = {
      prenom: form.prenom.trim(),
      nom: form.nom.trim(),
      telephone: form.telephone.replace(/\s+/g, ''),
      contexte: form.contexte.trim() || 'Non précisé',
      interets: form.interets
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      notes: form.notes.trim(),
      niveauInteret: form.niveauInteret,
      statut: form.statut,
    }

    const now = new Date().toISOString()
    if (editingId) {
      onChange(
        contacts.map((c) =>
          c.id === editingId ? { ...c, ...payload, updatedAt: now } : c,
        ),
      )
    } else {
      onChange([
        ...contacts,
        {
          id: createId('contact'),
          ...payload,
          createdAt: now,
          updatedAt: now,
        },
      ])
    }
    resetForm()
  }

  function handleDelete(id: string) {
    if (!confirm('Supprimer ce contact ?')) return
    onChange(contacts.filter((c) => c.id !== id))
  }

  async function handleImport(file: File) {
    const text = await file.text()
    const rows = parseContactsCsv(text)
    if (!rows.length) {
      alert('Aucun contact valide trouvé dans le CSV.')
      return
    }
    const now = new Date().toISOString()
    const imported: Contact[] = rows.map((r) => ({
      ...r,
      id: createId('contact'),
      createdAt: now,
      updatedAt: now,
    }))
    onChange([...contacts, ...imported])
    alert(`${imported.length} contact(s) importé(s).`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Contacts</h2>
          <p className="text-sm text-slate-500">
            {contacts.length} contact{contacts.length > 1 ? 's' : ''} enregistré
            {contacts.length > 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-4 w-4" />
            Import CSV
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void handleImport(file)
              e.target.value = ''
            }}
          />
          <button
            type="button"
            onClick={() => {
              setEditingId(null)
              setForm(emptyForm)
              setShowForm(true)
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" />
            Ajouter
          </button>
        </div>
      </div>

      <input
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Rechercher un contact…"
        className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm outline-none ring-brand-500 focus:ring-2"
      />

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-line bg-white p-4 shadow-sm"
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-medium text-slate-900">
              {editingId ? 'Modifier le contact' : 'Nouveau contact'}
            </h3>
            <button type="button" onClick={resetForm} className="text-slate-400 hover:text-slate-600">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Prénom *">
              <input
                required
                value={form.prenom}
                onChange={(e) => setForm({ ...form, prenom: e.target.value })}
                className="input"
              />
            </Field>
            <Field label="Nom">
              <input
                value={form.nom}
                onChange={(e) => setForm({ ...form, nom: e.target.value })}
                className="input"
              />
            </Field>
            <Field label="Téléphone *">
              <input
                required
                value={form.telephone}
                onChange={(e) => setForm({ ...form, telephone: e.target.value })}
                placeholder="+33612345678"
                className="input"
              />
            </Field>
            <Field label="Contexte de rencontre">
              <input
                value={form.contexte}
                onChange={(e) => setForm({ ...form, contexte: e.target.value })}
                placeholder="Tinder, Bumble, soirée…"
                className="input"
              />
            </Field>
            <Field label="Centres d'intérêt (séparés par des virgules)">
              <input
                value={form.interets}
                onChange={(e) => setForm({ ...form, interets: e.target.value })}
                placeholder="voyage, cuisine, sport"
                className="input"
              />
            </Field>
            <Field label="Niveau d'intérêt (1-5)">
              <input
                type="range"
                min={1}
                max={5}
                value={form.niveauInteret}
                onChange={(e) =>
                  setForm({ ...form, niveauInteret: Number(e.target.value) })
                }
                className="w-full"
              />
              <span className="text-xs text-slate-500">{form.niveauInteret}/5</span>
            </Field>
            <Field label="Statut">
              <select
                value={form.statut}
                onChange={(e) =>
                  setForm({ ...form, statut: e.target.value as ContactStatus })
                }
                className="input"
              >
                {Object.entries(CONTACT_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Notes">
              <textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={2}
                className="input"
              />
            </Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl px-4 py-2 text-sm text-slate-600 hover:bg-slate-100"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              {editingId ? 'Enregistrer' : 'Créer'}
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-400">
            CSV attendu : prenom,nom,telephone,contexte,interets,notes,niveau,statut
          </p>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            Aucun contact pour le moment.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtered.map((c) => (
              <li
                key={c.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-slate-900">
                      {c.prenom} {c.nom}
                    </span>
                    <StatusBadge status={c.statut} />
                    <span className="text-xs text-warn-700">
                      {'★'.repeat(c.niveauInteret)}
                      {'☆'.repeat(5 - c.niveauInteret)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {c.telephone} · {c.contexte}
                    {c.interets.length > 0 ? ` · ${c.interets.join(', ')}` : ''}
                  </p>
                  {c.notes && (
                    <p className="mt-1 text-xs text-slate-400">{c.notes}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(c)}
                    className="rounded-lg border border-line p-2 text-slate-600 hover:bg-slate-50"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="rounded-lg border border-danger-50 p-2 text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <label className="block space-y-1 text-left text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      {children}
    </label>
  )
}

function StatusBadge({ status }: { status: ContactStatus }) {
  const colors: Record<ContactStatus, string> = {
    actif: 'bg-brand-50 text-brand-700',
    en_attente: 'bg-warn-50 text-warn-700',
    termine: 'bg-slate-100 text-slate-600',
    archive: 'bg-danger-50 text-danger-600',
  }
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${colors[status]}`}>
      {CONTACT_STATUS_LABELS[status]}
    </span>
  )
}
