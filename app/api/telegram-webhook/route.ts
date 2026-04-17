import { NextRequest, NextResponse } from 'next/server'
import { validateTelegramRequest, extractMessageData } from '@/lib/telegram'
import { supabase } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  // Validate the request is from Telegram via secret token
  const secretToken = req.headers.get('x-telegram-bot-api-secret-token')
  if (!validateTelegramRequest(secretToken)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const data = extractMessageData(body as Parameters<typeof extractMessageData>[0])

  // Not a text message — ignore silently (Telegram expects 200)
  if (!data) {
    return NextResponse.json({ ok: true })
  }

  // Only store messages from the configured chat
  const allowedChatId = process.env.TELEGRAM_CHAT_ID
  if (allowedChatId && String(data.chat_id) !== allowedChatId) {
    return NextResponse.json({ ok: true })
  }

  const { error } = await supabase.from('goat_club_messages').upsert(
    {
      message_id: data.message_id,
      sender_name: data.sender_name,
      sender_id: data.sender_id,
      message_text: data.message_text,
      timestamp: data.timestamp,
      chat_id: data.chat_id,
    },
    { onConflict: 'message_id' },
  )

  if (error) {
    console.error('[telegram-webhook] Supabase upsert error:', error)
    // Still return 200 so Telegram does not keep retrying
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ ok: true })
}
