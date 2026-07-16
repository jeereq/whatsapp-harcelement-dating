import type { Contact, MessageTone, TemplateCategory, AppConfig } from '../types'
import { generateFromTemplate } from './templates'

interface GenerateOptions {
  contact: Contact
  categorie: TemplateCategory
  ton: MessageTone
  config: AppConfig
  extraInstruction?: string
}

export async function generateMessage(options: GenerateOptions): Promise<string> {
  const { contact, categorie, ton, config, extraInstruction } = options

  if (config.apiProvider === 'openai' && config.openaiApiKey) {
    return generateWithOpenAI(options)
  }
  if (config.apiProvider === 'gemini' && config.geminiApiKey) {
    return generateWithGemini(options)
  }

  const base = generateFromTemplate(contact, categorie, ton, config.prenomUtilisateur)
  if (extraInstruction?.trim()) {
    return `${base}\n\n(${extraInstruction.trim()})`
  }
  return base
}

function buildPrompt(options: GenerateOptions): string {
  const { contact, categorie, ton, config, extraInstruction } = options
  return `Tu es un assistant qui aide à rédiger des messages WhatsApp de dating respectueux, naturels et non insistants.
Rédige UN SEUL message court (2 à 4 phrases max) en français.
Ton: ${ton}
Catégorie: ${categorie}
Expéditeur: ${config.prenomUtilisateur || 'Utilisateur'}
Destinataire: ${contact.prenom} ${contact.nom}
Contexte de rencontre: ${contact.contexte}
Centres d'intérêt: ${contact.interets.join(', ') || 'non précisés'}
Notes: ${contact.notes || 'aucune'}
Consignes supplémentaires: ${extraInstruction || 'aucune'}
Ne mets pas de guillemets autour du message. Pas d'emoji excessifs. Pas de harcèlement, pas de pression.`
}

async function generateWithOpenAI(options: GenerateOptions): Promise<string> {
  const { config } = options
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.openaiApiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'Tu rédiges des messages de dating courts et respectueux.' },
        { role: 'user', content: buildPrompt(options) },
      ],
      temperature: 0.85,
      max_tokens: 220,
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`OpenAI: ${response.status} — ${err}`)
  }

  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[]
  }
  const text = data.choices?.[0]?.message?.content?.trim()
  if (!text) throw new Error('Réponse OpenAI vide')
  return text
}

async function generateWithGemini(options: GenerateOptions): Promise<string> {
  const { config } = options
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${config.geminiApiKey}`
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: buildPrompt(options) }] }],
      generationConfig: { temperature: 0.85, maxOutputTokens: 220 },
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`Gemini: ${response.status} — ${err}`)
  }

  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[]
  }
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
  if (!text) throw new Error('Réponse Gemini vide')
  return text
}
