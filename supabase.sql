create table public.analyses (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (char_length(title) <= 200),
  score int not null check (score between 0 and 100),
  status text not null default 'saved' check (status in ('saved','applied','interview','offer','rejected')),
  notes text not null default '' check (char_length(notes) <= 2000),
  missing jsonb not null default '[]',
  created_at timestamptz not null default now()
);
alter table public.analyses enable row level security;
create policy "own rows only" on public.analyses for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.analyses to authenticated;
