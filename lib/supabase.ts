import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY!

export const supabase = createClient(supabaseUrl, supabaseServiceKey)

export interface GoatClubMessage {
  id?: string
  message_id: number
  sender_name: string
  sender_id: number
  message_text: string
  timestamp: string
  chat_id: number
  created_at?: string
}

export interface DailyBrief {
  id?: string
  brief_date: string
  brief_content: BriefContent
  html_output: string
  delivered_at?: string
  delivery_status?: string
  created_at?: string
}

export interface BriefContent {
  topics_summary: string[]
  tone_temperature: {
    status: 'Positive' | 'Neutral' | 'Mixed' | 'Tense'
    explanation: string
  }
  action_items: {
    action: string
    context: string
    owner: string
  }[]
  unanswered_questions: {
    question: string
    asked_by: string
    timestamp: string
  }[]
  notable_mentions: string[]
}
