import Anthropic from '@anthropic-ai/sdk'
import type { BriefContent, GoatClubMessage } from './supabase'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })

export async function generateBriefContent(
  messages: GoatClubMessage[],
  date: string,
): Promise<BriefContent> {
  const formattedMessages = messages
    .map(
      (m) =>
        `[${new Date(m.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'America/New_York' })}] ${m.sender_name}: ${m.message_text}`,
    )
    .join('\n')

  const prompt = `You are an ops intelligence assistant for Goated Golf, a golf apparel and equipment brand.
Analyze the following Telegram messages from ${date} and return ONLY a valid JSON object with these exact keys:

{
  "topics_summary": ["string (bullet list of main discussion topics)"],
  "tone_temperature": { "status": "Positive" | "Neutral" | "Mixed" | "Tense", "explanation": "string" },
  "action_items": [{ "action": "string", "context": "string", "owner": "string" }],
  "unanswered_questions": [{ "question": "string", "asked_by": "string", "timestamp": "string" }],
  "notable_mentions": ["string"]
}

Return ONLY the JSON object. No markdown, no explanation, no code fences.

Messages:
${formattedMessages}`

  const response = await anthropic.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 2048,
    system:
      'You are a precise ops intelligence assistant. You return only valid JSON. No markdown, no explanation.',
    messages: [{ role: 'user', content: prompt }],
  })

  const rawText = response.content[0].type === 'text' ? response.content[0].text : ''

  // Strip any accidental markdown fences
  const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()

  const parsed: BriefContent = JSON.parse(cleaned)
  return parsed
}
