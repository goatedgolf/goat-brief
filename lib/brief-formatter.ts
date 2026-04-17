import type { BriefContent } from './supabase'

const TONE_COLORS: Record<string, string> = {
  Positive: '#22c55e',
  Neutral: '#94a3b8',
  Mixed: '#f59e0b',
  Tense: '#ef4444',
}

function toneChip(status: string): string {
  const color = TONE_COLORS[status] ?? '#94a3b8'
  return `<span style="display:inline-block;padding:3px 12px;border-radius:999px;background:${color};color:#fff;font-size:13px;font-weight:700;letter-spacing:0.5px;">${status}</span>`
}

export function formatBriefAsHtml(brief: BriefContent, date: string): string {
  const topicRows = brief.topics_summary
    .map(
      (t) =>
        `<li style="margin:6px 0;color:#cbd5e1;font-size:15px;">• ${escHtml(t)}</li>`,
    )
    .join('')

  const actionRows =
    brief.action_items.length > 0
      ? brief.action_items
          .map(
            (a) => `
          <tr>
            <td style="padding:10px 12px;border-bottom:1px solid #1e293b;color:#e2e8f0;font-size:14px;">${escHtml(a.action)}</td>
            <td style="padding:10px 12px;border-bottom:1px solid #1e293b;color:#94a3b8;font-size:13px;">${escHtml(a.context)}</td>
            <td style="padding:10px 12px;border-bottom:1px solid #1e293b;color:#38bdf8;font-size:13px;white-space:nowrap;">${escHtml(a.owner)}</td>
          </tr>`,
          )
          .join('')
      : `<tr><td colspan="3" style="padding:10px 12px;color:#475569;font-size:14px;font-style:italic;">No action items identified.</td></tr>`

  const questionRows =
    brief.unanswered_questions.length > 0
      ? brief.unanswered_questions
          .map(
            (q) => `
          <tr>
            <td style="padding:10px 12px;border-bottom:1px solid #1e293b;color:#e2e8f0;font-size:14px;">${escHtml(q.question)}</td>
            <td style="padding:10px 12px;border-bottom:1px solid #1e293b;color:#94a3b8;font-size:13px;white-space:nowrap;">${escHtml(q.asked_by)}</td>
            <td style="padding:10px 12px;border-bottom:1px solid #1e293b;color:#64748b;font-size:12px;white-space:nowrap;">${escHtml(q.timestamp)}</td>
          </tr>`,
          )
          .join('')
      : `<tr><td colspan="3" style="padding:10px 12px;color:#475569;font-size:14px;font-style:italic;">No unanswered questions.</td></tr>`

  const mentionRows = brief.notable_mentions
    .map(
      (m) =>
        `<li style="margin:6px 0;color:#cbd5e1;font-size:15px;">⚡ ${escHtml(m)}</li>`,
    )
    .join('')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>🐐 Goat Club Daily Brief — ${escHtml(date)}</title>
</head>
<body style="margin:0;padding:0;background:#0f172a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f172a;padding:32px 0;">
    <tr>
      <td align="center">
        <table width="620" cellpadding="0" cellspacing="0" style="max-width:620px;width:100%;">

          <!-- HEADER -->
          <tr>
            <td style="background:linear-gradient(135deg,#1e293b 0%,#0f172a 100%);border:1px solid #334155;border-radius:12px 12px 0 0;padding:32px 36px;text-align:center;">
              <div style="font-size:36px;margin-bottom:8px;">🐐</div>
              <div style="font-size:24px;font-weight:800;color:#f1f5f9;letter-spacing:2px;text-transform:uppercase;">GOAT CLUB DAILY BRIEF</div>
              <div style="font-size:14px;color:#64748b;margin-top:8px;letter-spacing:1px;">${escHtml(date)}</div>
              <div style="width:60px;height:3px;background:linear-gradient(90deg,#38bdf8,#6366f1);margin:16px auto 0;border-radius:2px;"></div>
            </td>
          </tr>

          <!-- WHAT WAS DISCUSSED -->
          <tr>
            <td style="background:#1e293b;border-left:1px solid #334155;border-right:1px solid #334155;padding:28px 36px 20px;">
              <div style="font-size:13px;font-weight:700;color:#38bdf8;letter-spacing:2px;text-transform:uppercase;margin-bottom:16px;">📋 What Was Discussed</div>
              <ul style="margin:0;padding:0;list-style:none;">
                ${topicRows}
              </ul>
            </td>
          </tr>

          <!-- DIVIDER -->
          <tr><td style="background:#1e293b;border-left:1px solid #334155;border-right:1px solid #334155;padding:0 36px;"><div style="height:1px;background:#334155;"></div></td></tr>

          <!-- TONE & TEMPERATURE -->
          <tr>
            <td style="background:#1e293b;border-left:1px solid #334155;border-right:1px solid #334155;padding:24px 36px;">
              <div style="font-size:13px;font-weight:700;color:#38bdf8;letter-spacing:2px;text-transform:uppercase;margin-bottom:14px;">🌡️ Tone &amp; Temperature</div>
              <div style="margin-bottom:10px;">${toneChip(brief.tone_temperature.status)}</div>
              <div style="color:#94a3b8;font-size:14px;line-height:1.6;">${escHtml(brief.tone_temperature.explanation)}</div>
            </td>
          </tr>

          <!-- DIVIDER -->
          <tr><td style="background:#1e293b;border-left:1px solid #334155;border-right:1px solid #334155;padding:0 36px;"><div style="height:1px;background:#334155;"></div></td></tr>

          <!-- ACTION ITEMS -->
          <tr>
            <td style="background:#1e293b;border-left:1px solid #334155;border-right:1px solid #334155;padding:24px 36px;">
              <div style="font-size:13px;font-weight:700;color:#38bdf8;letter-spacing:2px;text-transform:uppercase;margin-bottom:14px;">✅ Action Items</div>
              <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                <thead>
                  <tr>
                    <th style="padding:8px 12px;text-align:left;font-size:11px;color:#475569;font-weight:600;letter-spacing:1px;text-transform:uppercase;border-bottom:1px solid #334155;">Action</th>
                    <th style="padding:8px 12px;text-align:left;font-size:11px;color:#475569;font-weight:600;letter-spacing:1px;text-transform:uppercase;border-bottom:1px solid #334155;">Context</th>
                    <th style="padding:8px 12px;text-align:left;font-size:11px;color:#475569;font-weight:600;letter-spacing:1px;text-transform:uppercase;border-bottom:1px solid #334155;">Owner</th>
                  </tr>
                </thead>
                <tbody>${actionRows}</tbody>
              </table>
            </td>
          </tr>

          <!-- DIVIDER -->
          <tr><td style="background:#1e293b;border-left:1px solid #334155;border-right:1px solid #334155;padding:0 36px;"><div style="height:1px;background:#334155;"></div></td></tr>

          <!-- UNANSWERED QUESTIONS -->
          <tr>
            <td style="background:#1e293b;border-left:1px solid #334155;border-right:1px solid #334155;padding:24px 36px;">
              <div style="font-size:13px;font-weight:700;color:#38bdf8;letter-spacing:2px;text-transform:uppercase;margin-bottom:14px;">❓ Unanswered Questions</div>
              <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                <thead>
                  <tr>
                    <th style="padding:8px 12px;text-align:left;font-size:11px;color:#475569;font-weight:600;letter-spacing:1px;text-transform:uppercase;border-bottom:1px solid #334155;">Question</th>
                    <th style="padding:8px 12px;text-align:left;font-size:11px;color:#475569;font-weight:600;letter-spacing:1px;text-transform:uppercase;border-bottom:1px solid #334155;">Asked By</th>
                    <th style="padding:8px 12px;text-align:left;font-size:11px;color:#475569;font-weight:600;letter-spacing:1px;text-transform:uppercase;border-bottom:1px solid #334155;">Time</th>
                  </tr>
                </thead>
                <tbody>${questionRows}</tbody>
              </table>
            </td>
          </tr>

          <!-- DIVIDER -->
          <tr><td style="background:#1e293b;border-left:1px solid #334155;border-right:1px solid #334155;padding:0 36px;"><div style="height:1px;background:#334155;"></div></td></tr>

          <!-- NOTABLE MENTIONS -->
          <tr>
            <td style="background:#1e293b;border-left:1px solid #334155;border-right:1px solid #334155;padding:24px 36px 28px;">
              <div style="font-size:13px;font-weight:700;color:#38bdf8;letter-spacing:2px;text-transform:uppercase;margin-bottom:14px;">⚡ Notable Mentions</div>
              <ul style="margin:0;padding:0;list-style:none;">
                ${mentionRows || '<li style="color:#475569;font-style:italic;font-size:14px;">Nothing notable flagged.</li>'}
              </ul>
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td style="background:#0f172a;border:1px solid #334155;border-top:none;border-radius:0 0 12px 12px;padding:20px 36px;text-align:center;">
              <div style="font-size:12px;color:#334155;letter-spacing:1px;">Powered by <span style="color:#475569;font-weight:600;">TCON Labs</span></div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

function escHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}
