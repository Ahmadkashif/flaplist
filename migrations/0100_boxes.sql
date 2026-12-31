-- A box of things on its way abroad.
create table parcel (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  -- Counts up in each workspace: 1, 2, 3.
  number integer not null,
  country text not null,
  service text not null default 'priority' check (service in ('priority', 'packet')),
  kind text not null default 'gift' check (kind in ('gift', 'sale')),
  -- The language the family reads: en, es or tl.
  lang text not null default 'en' check (lang in ('en', 'es', 'tl')),
  sender text not null default '{}',
  receiver text not null default '{}',
  -- "First Last" of the sender, for the list and for finding the family again.
  family text not null default '',
  lines text not null default '[]',
  -- Things taken out, newest first, so that they can be put back.
  removed text not null default '[]',
  box_grams integer,
  size text not null default '',
  if_undelivered text not null default 'return' check (if_undelivered in ('return', 'abandon')),
  note text not null default '',
  listed_at text,
  status text not null default 'open' check (status in ('open', 'ready', 'sent', 'delivered', 'held', 'returned')),
  ready_by text not null default '',
  ready_at text,
  sent_on text,
  outcome_on text,
  outcome_note text not null default '',
  copied_from integer
);
create unique index parcel_number on parcel (workspace_id, number);
create index parcel_family on parcel (workspace_id, family);
-- What customs held or sent back. The next box with the same thing to the same country shows it.
create table trouble (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  parcel_id text not null references parcel(id) on delete cascade,
  parcel_number integer not null,
  country text not null,
  good text not null,
  name text not null,
  how text not null check (how in ('held', 'returned')),
  why text not null
);
create index trouble_good on trouble (workspace_id, country, good);
create table paper (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  parcel_id text not null references parcel(id) on delete cascade,
  file_id text not null,
  number integer not null,
  kind text not null check (kind in ('counter', 'family', 'invoice')),
  by_name text not null
);
create index paper_parcel on paper (workspace_id, parcel_id);
