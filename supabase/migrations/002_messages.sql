begin;
create table ds.messages(
  id int generated always as identity primary key,
  dedupe uuid not null unique,
  topic text not null check(topic in ('General question','Existing estimate','Privacy request','Accessibility')),
  email text not null check(length(email) between 3 and 180),
  body text not null check(length(body) between 1 and 2000),
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create index message_inbox on ds.messages(resolved, id desc);
alter table ds.messages enable row level security;
revoke all on ds.messages from public;
commit;
