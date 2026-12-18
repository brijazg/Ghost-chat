create table if not exists feedback (
  id bigserial primary key,
  user_id text not null,
  reference_id text not null,
  message text not null check (char_length(message) between 1 and 5000),
  created_at timestamptz not null default now()
);

create index if not exists feedback_user_created_idx
  on feedback (user_id, created_at desc);
