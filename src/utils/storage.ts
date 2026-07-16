import type {
  AppConfig,
  AppData,
  Contact,
  ScheduledMessage,
  Sequence,
} from '../types'
import { DEFAULT_CONFIG } from '../types'

const STORAGE_KEY = 'dating-whatsapp-app-v1'

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return {
        contacts: [],
        sequences: getDefaultSequences(),
        scheduledMessages: [],
        invitations: [],
        config: { ...DEFAULT_CONFIG },
      }
    }
    const parsed = JSON.parse(raw) as Partial<AppData>
    return {
      contacts: parsed.contacts ?? [],
      sequences: parsed.sequences?.length
        ? parsed.sequences
        : getDefaultSequences(),
      scheduledMessages: parsed.scheduledMessages ?? [],
      invitations: parsed.invitations ?? [],
      config: { ...DEFAULT_CONFIG, ...(parsed.config ?? {}) },
    }
  } catch {
    return {
      contacts: [],
      sequences: getDefaultSequences(),
      scheduledMessages: [],
      invitations: [],
      config: { ...DEFAULT_CONFIG },
    }
  }
}

export function saveAppData(data: AppData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function createId(prefix = 'id'): string {
  return `${prefix}_${crypto.randomUUID()}`
}

function getDefaultSequences(): Sequence[] {
  const now = new Date().toISOString()
  return [
    {
      id: 'seq_premier_contact',
      nom: 'Séquence Premier Contact',
      description:
        'Premier message le jour J, relance légère J+1, proposition de RDV J+3.',
      createdAt: now,
      etapes: [
        {
          id: 'step_1',
          label: 'Accroche initiale',
          dayOffset: 0,
          hourOffset: 0,
          categorie: 'premier_message',
          ton: 'leger',
        },
        {
          id: 'step_2',
          label: 'Relance douce',
          dayOffset: 1,
          hourOffset: 18,
          categorie: 'relance',
          ton: 'humoristique',
        },
        {
          id: 'step_3',
          label: 'Proposition de rendez-vous',
          dayOffset: 3,
          hourOffset: 12,
          categorie: 'proposition_rdv',
          ton: 'direct',
        },
      ],
    },
    {
      id: 'seq_relance_legere',
      nom: 'Séquence Relance Légère',
      description: 'Deux relances espacées pour reprendre contact sans pression.',
      createdAt: now,
      etapes: [
        {
          id: 'step_r1',
          label: 'Relance #1',
          dayOffset: 0,
          hourOffset: 2,
          categorie: 'relance',
          ton: 'leger',
        },
        {
          id: 'step_r2',
          label: 'Relance #2',
          dayOffset: 2,
          hourOffset: 19,
          categorie: 'relance',
          ton: 'attentionne',
        },
      ],
    },
    {
      id: 'seq_invitation',
      nom: 'Séquence Invitation',
      description: 'Compliment + proposition claire de rendez-vous.',
      createdAt: now,
      etapes: [
        {
          id: 'step_i1',
          label: 'Compliment personnalisé',
          dayOffset: 0,
          hourOffset: 1,
          categorie: 'compliment',
          ton: 'attentionne',
        },
        {
          id: 'step_i2',
          label: 'Invitation',
          dayOffset: 1,
          hourOffset: 17,
          categorie: 'proposition_rdv',
          ton: 'confident',
        },
      ],
    },
  ]
}

export function exportScheduleCsv(messages: ScheduledMessage[], contacts: Contact[]): string {
  const header = 'date,heure,prenom,telephone,message,statut'
  const rows = messages.map((m) => {
    const contact = contacts.find((c) => c.id === m.contactId)
    const d = new Date(m.scheduledAt)
    const date = d.toLocaleDateString('fr-FR')
    const heure = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    const prenom = contact?.prenom ?? ''
    const tel = contact?.telephone ?? ''
    const msg = `"${m.message.replace(/"/g, '""')}"`
    return [date, heure, prenom, tel, msg, m.status].join(',')
  })
  return [header, ...rows].join('\n')
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function parseContactsCsv(csv: string): Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>[] {
  const lines = csv
    .trim()
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0)
  if (lines.length < 2) return []

  const headers = splitCsvLine(lines[0]).map((h) => h.trim().toLowerCase())
  const idx = (names: string[]) => headers.findIndex((h) => names.includes(h))

  const iPrenom = idx(['prenom', 'prénom', 'first_name', 'firstname'])
  const iNom = idx(['nom', 'last_name', 'lastname'])
  const iTel = idx(['telephone', 'téléphone', 'phone', 'tel', 'numero', 'numéro'])
  const iContexte = idx(['contexte', 'context', 'source'])
  const iInterets = idx(['interets', 'intérêts', 'interests', 'centres_interet'])
  const iNotes = idx(['notes', 'note'])
  const iNiveau = idx(['niveau', 'niveauinteret', 'niveau_interet', 'interest_level'])
  const iStatut = idx(['statut', 'status'])

  return lines.slice(1).map((line) => {
    const cols = splitCsvLine(line)
    const get = (i: number) => (i >= 0 ? (cols[i] ?? '').trim() : '')
    const interetsRaw = get(iInterets)
    const niveau = Number(get(iNiveau) || '3')
    const statutRaw = get(iStatut).toLowerCase().replace(/\s+/g, '_')
    const statut =
      statutRaw === 'actif' ||
      statutRaw === 'en_attente' ||
      statutRaw === 'termine' ||
      statutRaw === 'archive'
        ? statutRaw
        : 'actif'

    return {
      prenom: get(iPrenom) || 'Inconnu',
      nom: get(iNom),
      telephone: get(iTel).replace(/\s+/g, ''),
      contexte: get(iContexte) || 'Non précisé',
      interets: interetsRaw
        ? interetsRaw.split(/[;|]/).map((s) => s.trim()).filter(Boolean)
        : [],
      notes: get(iNotes),
      niveauInteret: Number.isFinite(niveau) ? Math.min(5, Math.max(1, niveau)) : 3,
      statut,
    }
  })
}

function splitCsvLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current)
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current)
  return result
}

export function mergeConfig(partial: Partial<AppConfig>, current: AppConfig): AppConfig {
  return { ...current, ...partial }
}
