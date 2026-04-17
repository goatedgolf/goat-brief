import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { generateBriefContent } from '@/lib/claude'
import { formatBriefAsHtml } from '@/lib/brief-formatter'

function authorizeCron(req: NextRequest): boolean {
  // Vercel Cron sends Authorization: Bearer <CRON_SECRET>
  const authHeader = req.headers.get('authorization')
  const expected = process.env.CRON_SECRET
  if (!expected) return true // Local dev: skip if not set
  return authHeader === `Bearer ${expected}`
}

/**
 * Returns the start and end of the previous calendar day in ET,
 * expressed as UTC ISO strings for Supabase range queries.
 */
function previousDayRangeET(): { start: string; end: string; dateLabel: string } {
  const now = new Date()
  // Get current date in ET
  const etFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const etParts = etFormatter.formatToParts(now)
  const etYear = Number(etParts.find((p) => p.type === 'year')!.value)
  const etMonth = Number(etParts.find((p) => p.type === 'month')!.value) - 1
  const etDay = Number(etParts.find((p) => p.type === 'day')!.value)

  // Previous day in ET
  const prevDayET = new Date(Date.UTC(etYear, etMonth, etDay - 1))
  const dateLabel = prevDayET.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })

  // Build UTC boundaries: ET midnight = UTC+4 or UTC+5 depending on DST
  // We use 'America/New_York' offset from a known ET midnight
  const etMidnightStart = new Date(
    `${prevDayET.getUTCFullYear()}-${String(prevDayET.getUTCMonth() + 1).padStart(2, '0')}-${String(prevDayET.getUTCDate()).padStart(2, '0')}T00:00:00`,
  )
  const etMidnightEnd = new Date(
    `${etYear}-${String(etMonth + 1).padStart(2, '0')}-${String(etDay).padStart(2, '0')}T00:00:00`,
  )

  // Convert ET midnight to UTC via Intl
  function etMidnightToUTC(localDateStr: string): string {
    // localDateStr: "YYYY-MM-DDT00:00:00" in ET — parse via Intl trick
    const asET = new Date(localDateStr + ' EST') // rough — use proper conversion below
    void asET
    // Reliable approach: use a UTC Date and adjust by ET offset
    const etOffset = getETOffsetMinutes(new Date(localDateStr))
    const utc = new Date(new Date(localDateStr).getTime() - etOffset * 60 * 1000)
    return utc.toISOString()
  }

  function getETOffsetMinutes(d: Date): number {
    // ET is UTC-5 (EST) or UTC-4 (EDT)
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      hour: 'numeric',
      hour12: false,
    })
    const utcHour = d.getUTCHours()
    const etHour = Number(formatter.format(d))
    let diff = utcHour - etHour
    if (diff < 0) diff += 24
    return diff * 60
  }

  return {
    start: etMidnightToUTC(
      `${prevDayET.getUTCFullYear()}-${String(prevDayET.getUTCMonth() + 1).padStart(2, '0')}-${String(prevDayET.getUTCDate()).padStart(2, '0')}T00:00:00`,
    ),
    end: etMidnightToUTC(
      `${etYear}-${String(etMonth + 1).padStart(2, '0')}-${String(etDay).padStart(2, '0')}T00:00:00`,
    ),
    dateLabel,
  }
}

export async function POST(req: NextRequest) {
  if (!authorizeCron(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { start, end, dateLabel } = previousDayRangeET()
  const briefDate = start.slice(0, 10) // YYYY-MM-DD of prev day in UTC (close enough)

  // Fetch messages for previous day
  const { data: messages, error: fetchError } = await supabase
    .from('goat_club_messages')
    .select('*')
    .gte('timestamp', start)
    .lt('timestamp', end)
    .order('timestamp', { ascending: true })

  if (fetchError) {
    console.error('[generate-brief] Fetch error:', fetchError)
    return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 })
  }

  if (!messages || messages.length === 0) {
    console.log(`[generate-brief] No messages found for ${briefDate} — skipping.`)
    return NextResponse.json({ ok: true, message: 'No messages found' })
  }

  console.log(`[generate-brief] Processing ${messages.length} messages for ${briefDate}`)

  // Generate brief via Claude
  let briefContent
  try {
    briefContent = await generateBriefContent(messages, dateLabel)
  } catch (err) {
    console.error('[generate-brief] Claude error:', err)
    return NextResponse.json({ error: 'Claude generation failed' }, { status: 500 })
  }

  // Format as HTML
  const htmlOutput = formatBriefAsHtml(briefContent, dateLabel)

  // Save to daily_briefs
  const { error: saveError } = await supabase.from('daily_briefs').upsert(
    {
      brief_date: briefDate,
      brief_content: briefContent,
      html_output: htmlOutput,
      delivery_status: 'pending',
    },
    { onConflict: 'brief_date' },
  )

  if (saveError) {
    console.error('[generate-brief] Save error:', saveError)
    return NextResponse.json({ error: 'Failed to save brief' }, { status: 500 })
  }

  // Trigger delivery
  const origin = req.nextUrl.origin
  const deliverRes = await fetch(`${origin}/api/deliver-brief`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.CRON_SECRET ?? ''}`,
    },
    body: JSON.stringify({ brief_date: briefDate }),
  })

  if (!deliverRes.ok) {
    const body = await deliverRes.text()
    console.error('[generate-brief] Delivery failed:', body)
    return NextResponse.json({ error: 'Delivery failed', detail: body }, { status: 500 })
  }

  return NextResponse.json({ ok: true, brief_date: briefDate, message_count: messages.length })
}
