-- Goat Brief — Supabase Schema
-- Run this in the Supabase SQL editor

-- ─────────────────────────────────────────────
-- 1. Messages received from the Telegram group
-- ─────────────────────────────────────────────
create table if not exists goat_club_messages (
  id           uuid        primary key default gen_random_uuid(),
  message_id   bigint      not null unique,
  sender_name  text        not null,
  sender_id    bigint      not null,
  message_text text        not null,
  timestamp    timestamptz not null,
  chat_id      bigint      not null,
  created_at   timestamptz not null default now()
);

-- Index for the daily range query in generate-brief
create index if not exists idx_goat_club_messages_timestamp
  on goat_club_messages (timestamp);

-- ─────────────────────────────────────────────
-- 2. Saved daily briefs
-- ─────────────────────────────────────────────
create table if not exists daily_briefs (
  id              uuid        primary key default gen_random_uuid(),
  brief_date      date        not null unique,
  brief_content   jsonb       not null,
  html_output     text        not null,
  delivered_at    timestamptz,
  delivery_status text        not null default 'pending',
  created_at      timestamptz not null default now()
);

-- ─────────────────────────────────────────────
-- 3. Row-Level Security
-- These tables are accessed only from the server
-- with the service key, so RLS can simply block
-- all public access.
-- ─────────────────────────────────────────────
alter table goat_club_messages enable row level security;
alter table daily_briefs        enable row level security;

-- Service-role key bypasses RLS automatically in Supabase,
-- so no policies needed for server-side access.
-- Add a policy only if you later need anon/authenticated reads.
