begin;
create table if not exists public.corel_review_inboxes (
  id text primary key check (id ~ '^[a-f0-9]{32}$'),
  send_hash text not null check (send_hash ~ '^[a-f0-9]{64}$'),
  read_hash text not null check (read_hash ~ '^[a-f0-9]{64}$'),
  revision integer not null default 0,
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 250),
  receipts jsonb not null default '[]'::jsonb check (jsonb_typeof(receipts) = 'array' and jsonb_array_length(receipts) <= 2000),
  catalog jsonb not null default '[]'::jsonb check (jsonb_typeof(catalog) = 'array' and jsonb_array_length(catalog) <= 500),
  revoked boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.corel_review_inboxes enable row level security;
revoke all on table public.corel_review_inboxes from public, anon, authenticated;
grant select, insert, update on table public.corel_review_inboxes to service_role;
commit;
