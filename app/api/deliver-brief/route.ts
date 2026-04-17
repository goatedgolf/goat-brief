import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { supabase } from '@/lib/supabase'

const resend = new Resend(process.env.RESEND_API_KEY!)

function authorizeCron(req: NextRequest): boolean {
  const authHeader = req.headers.get('authorization')
  const expected = process.env.CRON_SECRET
  if (!expected) return true
  return authHeader === `Bearer ${expected}`
}

export async function POST(req: NextRequest) {
  if (!authorizeCron(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let briefDate: string
  try {
    const body = await req.json()
    briefDate = body.brief_date
    if (!briefDate) throw new Error('Missing brief_date')
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  // Fetch the brief
  const { data: brief, error: fetchError } = await supabase
    .from('daily_briefs')
    .select('*')
    .eq('brief_date', briefDate)
    .single()

  if (fetchError || !brief) {
    console.error('[deliver-brief] Fetch error:', fetchError)
    return NextResponse.json({ error: 'Brief not found' }, { status: 404 })
  }

  const recipients = (process.env.BRIEF_RECIPIENTS ?? '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean)

  if (recipients.length === 0) {
    console.error('[deliver-brief] No BRIEF_RECIPIENTS configured')
    return NextResponse.json({ error: 'No recipients configured' }, { status: 500 })
  }

  // Format date for subject line
  const displayDate = new Date(briefDate + 'T12:00:00Z').toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const { error: emailError } = await resend.emails.send({
    from: 'Goat Brief <brief@tconlabs.com>',
    to: recipients,
    subject: `🐐 Goat Club Daily Brief — ${displayDate}`,
    html: brief.html_output,
  })

  if (emailError) {
    console.error('[deliver-brief] Resend error:', emailError)

    await supabase
      .from('daily_briefs')
      .update({ delivery_status: 'failed' })
      .eq('brief_date', briefDate)

    return NextResponse.json({ error: 'Email delivery failed' }, { status: 500 })
  }

  // Mark delivered
  await supabase
    .from('daily_briefs')
    .update({
      delivery_status: 'delivered',
      delivered_at: new Date().toISOString(),
    })
    .eq('brief_date', briefDate)

  console.log(`[deliver-brief] Brief for ${briefDate} delivered to ${recipients.join(', ')}`)
  return NextResponse.json({ ok: true, brief_date: briefDate, recipients })
}
