export type ContactStatus = 'actif' | 'en_attente' | 'termine' | 'archive'

export type MessageTone =
  | 'humoristique'
  | 'mysterieux'
  | 'direct'
  | 'attentionne'
  | 'confident'
  | 'leger'

export type TemplateCategory =
  | 'premier_message'
  | 'relance'
  | 'proposition_rdv'
  | 'apres_rdv'
  | 'compliment'

export type ApiProvider = 'openai' | 'gemini' | 'none'

export interface Contact {
  id: string
  prenom: string
  nom: string
  telephone: string
  contexte: string
  interets: string[]
  notes: string
  niveauInteret: number
  statut: ContactStatus
  sequenceId?: string
  sequenceStartedAt?: string
  createdAt: string
  updatedAt: string
}

export interface MessageTemplate {
  id: string
  titre: string
  categorie: TemplateCategory
  ton: MessageTone
  contenu: string
}

export interface SequenceStep {
  id: string
  label: string
  dayOffset: number
  hourOffset: number
  templateId?: string
  messageCustom?: string
  categorie: TemplateCategory
  ton: MessageTone
}

export interface Sequence {
  id: string
  nom: string
  description: string
  etapes: SequenceStep[]
  createdAt: string
}

export interface ScheduledMessage {
  id: string
  contactId: string
  sequenceId: string
  stepId: string
  scheduledAt: string
  message: string
  status: 'pending' | 'sent' | 'skipped'
  sentAt?: string
}

export type SendMode = 'api' | 'link'

export type InvitationStatus = 'pending' | 'accepted' | 'declined'

export type GameDifficulty = 'facile' | 'normal' | 'hard'

export interface Invitation {
  id: string
  contactId?: string
  destinatairePrenom: string
  titre: string
  message: string
  lieu: string
  dateProposee: string
  createurPrenom: string
  createurTelephone: string
  difficulty: GameDifficulty
  status: InvitationStatus
  respondedAt?: string
  createdAt: string
}

/** Payload encodé dans l’URL partagée (pas besoin du localStorage du créateur). */
export interface InvitationSharePayload {
  id: string
  destinatairePrenom: string
  titre: string
  message: string
  lieu: string
  dateProposee: string
  createurPrenom: string
  createurTelephone: string
  difficulty?: GameDifficulty
}

export interface AppConfig {
  prenomUtilisateur: string
  telephoneUtilisateur: string
  styleDefaut: MessageTone
  heureDebut: number
  heureFin: number
  apiProvider: ApiProvider
  openaiApiKey: string
  geminiApiKey: string
  /** api = envoi auto via serveur local (votre numéro) ; link = wa.me manuel */
  sendMode: SendMode
}

export interface AppData {
  contacts: Contact[]
  sequences: Sequence[]
  scheduledMessages: ScheduledMessage[]
  invitations: Invitation[]
  config: AppConfig
}

export const DEFAULT_CONFIG: AppConfig = {
  prenomUtilisateur: '',
  telephoneUtilisateur: '',
  styleDefaut: 'leger',
  heureDebut: 10,
  heureFin: 22,
  apiProvider: 'none',
  openaiApiKey: '',
  geminiApiKey: '',
  sendMode: 'api',
}

export const CONTACT_STATUS_LABELS: Record<ContactStatus, string> = {
  actif: 'Actif',
  en_attente: 'En attente',
  termine: 'Terminé',
  archive: 'Archivé',
}

export const TONE_LABELS: Record<MessageTone, string> = {
  humoristique: 'Humoristique',
  mysterieux: 'Mystérieux',
  direct: 'Direct',
  attentionne: 'Attentionné',
  confident: 'Confiant',
  leger: 'Léger',
}

export const CATEGORY_LABELS: Record<TemplateCategory, string> = {
  premier_message: 'Premier message',
  relance: 'Relance',
  proposition_rdv: 'Proposition de rendez-vous',
  apres_rdv: 'Après rendez-vous',
  compliment: 'Compliment',
}
