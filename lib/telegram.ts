export interface TelegramUpdate {
  update_id: number
  message?: TelegramMessage
}

export interface TelegramMessage {
  message_id: number
  from?: {
    id: number
    first_name: string
    last_name?: string
    username?: string
  }
  chat: {
    id: number
    type: string
  }
  date: number
  text?: string
}

/**
 * Validates that the incoming request has the correct Telegram webhook secret.
 * Telegram sends the secret in the X-Telegram-Bot-Api-Secret-Token header when
 * you register the webhook with a secret_token parameter.
 */
export function validateTelegramRequest(secretTokenHeader: string | null): boolean {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET
  if (!expected) return true // Skip validation if not configured
  return secretTokenHeader === expected
}

export function extractMessageData(update: TelegramUpdate) {
  const msg = update.message
  if (!msg || !msg.text) return null

  const firstName = msg.from?.first_name ?? 'Unknown'
  const lastName = msg.from?.last_name ?? ''
  const sender_name = lastName ? `${firstName} ${lastName}` : firstName

  return {
    message_id: msg.message_id,
    sender_name,
    sender_id: msg.from?.id ?? 0,
    message_text: msg.text,
    timestamp: new Date(msg.date * 1000).toISOString(),
    chat_id: msg.chat.id,
  }
}
