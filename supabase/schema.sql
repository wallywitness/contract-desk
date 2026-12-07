-- Contract Desk database schema for Supabase.
-- Run this once in the Supabase SQL Editor (Dashboard > SQL Editor > New query > paste > Run).

create table if not exists consultants (
  id text primary key,
  name text not null check (length(name) <= 120),
  title text check (length(title) <= 120),
  skills text check (length(skills) <= 300),
  pay numeric(10,2) default 0,
  updated_at timestamptz default now()
);

create table if not exists leads (
  id text primary key,
  company text not null check (length(company) <= 160),
  contact text check (length(contact) <= 120),
  need text check (length(need) <= 300),
  value numeric(12,2) default 0,
  stage text not null default 'New' check (stage in ('New','Qualified','Proposal','Won','Lost')),
  created date,
  updated_at timestamptz default now()
);

create table if not exists quotes (
  id text primary key,
  number text not null,
  client text not null check (length(client) <= 160),
  lead_id text,
  status text not null default 'Draft' check (status in ('Draft','Sent','Approved','Declined')),
  created date,
  sent date,
  approved date,
  lines jsonb not null default '[]',
  updated_at timestamptz default now()
);

create table if not exists engagements (
  id text primary key,
  client text not null check (length(client) <= 160),
  quote_id text,
  consultant_id text,
  role text check (length(role) <= 120),
  bill numeric(10,2) default 0,
  pay numeric(10,2) default 0,
  hpw numeric(6,2) default 40,
  start_date date not null,
  end_date date not null,
  updated_at timestamptz default now()
);

create table if not exists timesheets (
  id text primary key,
  engagement_id text not null,
  consultant_id text,
  week date not null,
  hours numeric(6,2) not null check (hours >= 0 and hours <= 168),
  status text not null default 'Submitted' check (status in ('Submitted','Approved','Rejected')),
  invoice_id text,
  updated_at timestamptz default now()
);

create table if not exists expenses (
  id text primary key,
  engagement_id text not null,
  spent_on date not null,
  category text,
  amount numeric(10,2) not null check (amount >= 0),
  billable boolean default true,
  note text check (length(note) <= 300),
  status text not null default 'Pending' check (status in ('Pending','Approved')),
  invoice_id text,
  updated_at timestamptz default now()
);

create table if not exists invoices (
  id text primary key,
  number text not null,
  client text not null,
  engagement_id text,
  status text not null default 'Draft' check (status in ('Draft','Sent','Paid')),
  created date,
  issued date,
  due date,
  paid_on date,
  lines jsonb not null default '[]',
  ts jsonb not null default '[]',
  ex jsonb not null default '[]',
  updated_at timestamptz default now()
);

-- Public demo access: anyone with the site can read and change the demo data.
-- The nightly reset (/api/reset) restores the sample data.
-- For a real company, replace these policies with ones tied to signed-in users.
do $$
declare t text;
begin
  foreach t in array array['consultants','leads','quotes','engagements','timesheets','expenses','invoices'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "public demo access" on %I', t);
    execute format('create policy "public demo access" on %I for all to anon, authenticated using (true) with check (true)', t);
    execute format('grant select, insert, update, delete on %I to anon, authenticated', t);
  end loop;
end $$;

-- Live updates, so every open browser sees changes from other visitors.
do $$
declare t text;
begin
  foreach t in array array['consultants','leads','quotes','engagements','timesheets','expenses','invoices'] loop
    begin
      execute format('alter publication supabase_realtime add table %I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
