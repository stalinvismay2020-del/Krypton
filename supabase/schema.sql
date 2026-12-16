-- KRYPTON conversation storage.
-- Run this in the SQL Editor of the Supabase project you explicitly choose for KRYPTON.
-- Do not reuse another app's database without checking its owner and existing schema.

create table if not exists public.krypton_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.krypton_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.krypton_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 8000),
  created_at timestamptz not null default now()
);

create index if not exists krypton_conversations_user_updated_idx
  on public.krypton_conversations(user_id, updated_at desc);
create index if not exists krypton_messages_conversation_created_idx
  on public.krypton_messages(conversation_id, created_at asc);

alter table public.krypton_conversations enable row level security;
alter table public.krypton_messages enable row level security;

drop policy if exists "Users can read their own KRYPTON conversations" on public.krypton_conversations;
create policy "Users can read their own KRYPTON conversations"
  on public.krypton_conversations for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own KRYPTON conversations" on public.krypton_conversations;
create policy "Users can create their own KRYPTON conversations"
  on public.krypton_conversations for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own KRYPTON conversations" on public.krypton_conversations;
create policy "Users can update their own KRYPTON conversations"
  on public.krypton_conversations for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own KRYPTON conversations" on public.krypton_conversations;
create policy "Users can delete their own KRYPTON conversations"
  on public.krypton_conversations for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can read their own KRYPTON messages" on public.krypton_messages;
create policy "Users can read their own KRYPTON messages"
  on public.krypton_messages for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own KRYPTON messages" on public.krypton_messages;
create policy "Users can create their own KRYPTON messages"
  on public.krypton_messages for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.krypton_conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users can delete their own KRYPTON messages" on public.krypton_messages;
create policy "Users can delete their own KRYPTON messages"
  on public.krypton_messages for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.krypton_conversations to authenticated;
grant select, insert, delete on public.krypton_messages to authenticated;
