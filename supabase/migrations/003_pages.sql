begin;
create table ds.site_pages (
  path text primary key check (path in ('services','services/asphalt','services/concrete','how-it-works','photo-guide','service-area','faq','work')),
  draft jsonb check (jsonb_typeof(draft) = 'object'),
  live jsonb check (jsonb_typeof(live) = 'object'),
  revision integer not null default 0 check (revision >= 0),
  published_at timestamptz
);
alter table ds.site_pages enable row level security;
revoke all on ds.site_pages from public;
commit;
