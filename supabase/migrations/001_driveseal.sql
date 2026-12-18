begin;
create schema ds;
revoke all on schema ds from public;
create table ds.settings(singleton boolean primary key default true check(singleton), contents jsonb not null);
create table ds.zones(zip text primary key check(zip ~ '^[0-9]{5}$'),city text not null);
create table ds.rates(
 id uuid primary key default gen_random_uuid(), material text not null check(material in ('Asphalt','Concrete')),
 low int not null check(low>0), high int not null check(high>=low), minimum int not null check(minimum>=0),
 active boolean not null, current_version boolean not null default true, created_at timestamptz not null default now()
);
create unique index one_current_rate on ds.rates(material) where current_version;
create table ds.projects(
 id uuid primary key default gen_random_uuid(), city text not null, material text not null, area int,
 before_id uuid not null unique, after_id uuid not null unique, published boolean not null default false, hero boolean not null default false,
 permission_at timestamptz, created_at timestamptz not null default now(),
 check (not published or permission_at is not null), check(not hero or published), check(before_id<>after_id)
);
create unique index one_hero on ds.projects(hero) where hero;
create table ds.sources(code text primary key,label text not null,opens int not null default 0, project_id uuid references ds.projects on delete set null,created_at timestamptz not null default now());
create table ds.requests(
 id int generated always as identity primary key, idempotency uuid not null, zip text not null, city text, material text not null,
 measure jsonb not null, price jsonb not null, rate_id uuid references ds.rates, contact jsonb not null,
 source text references ds.sources, status text default 'New' not null check(status in ('New','Reviewing','Quoted','Scheduled','Completed','Lost')),
 notes text not null default '', confirmed int, scheduled date, created_at timestamptz not null default now()
);
create unique index request_once on ds.requests(idempotency);
create index request_inbox on ds.requests(status,created_at desc);
create index request_source on ds.requests(source);
create table ds.photos(
 id uuid primary key, scope text not null check(scope in ('lead','portfolio')), session_hash text not null, position int not null default 0,
 request_id int references ds.requests, project_id uuid references ds.projects, created_at timestamptz not null default now(),
 ready boolean not null default false,
 check((scope='lead' and project_id is null) or (scope='portfolio' and request_id is null))
);
create index temp_files on ds.photos(created_at) where request_id is null and project_id is null;
create index photo_order on ds.photos(request_id, position);
create table ds.marks(
 photo_id uuid not null references ds.photos on delete cascade, position int not null, x double precision not null check(x between 0 and 1),
 y double precision not null check(y between 0 and 1), kind text not null, note text not null, primary key(photo_id,position)
);
create table ds.history(id serial primary key,request_id int not null references ds.requests,status text not null,created_at timestamptz not null default now());
create index request_timeline on ds.history(request_id,id);
create table ds.notifications(request_id int primary key references ds.requests, delivery text not null default 'Pending', attempts int not null default 0, available_at timestamptz not null default now());
create index mail_queue on ds.notifications(available_at) where delivery<>'Sent';
create table ds.limits(key text primary key, hits int not null, expires timestamptz not null);
create index limit_expiry on ds.limits(expires);
do $$
declare t text;
begin
 for t in select tablename from pg_tables where schemaname='ds' loop
   execute format('alter table ds.%I enable row level security',t);
 end loop;
 if to_regclass('storage.buckets') is not null then
   insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
     values ('ds-leads','ds-leads',false,10485760,array['image/jpeg']),('ds-portfolio','ds-portfolio',false,10485760,array['image/jpeg'])
     on conflict(id) do update set public=false;
   execute $policy$create policy ds_no_client_files on storage.objects as restrictive for all to anon, authenticated
     using(bucket_id not in ('ds-leads','ds-portfolio')) with check(bucket_id not in ('ds-leads','ds-portfolio'))$policy$;
 end if;
end $$;
commit;
