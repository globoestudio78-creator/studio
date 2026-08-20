-- Studia - Sistema de Gestão Escolar
-- Schema para Supabase (Postgres) - equivalente ao school.db (SQLite)

create table if not exists users (
  uid text primary key,
  email text unique not null,
  "displayName" text,
  role text check (role in ('admin', 'teacher')),
  subject text,
  "createdAt" timestamp default now()
);

create table if not exists schedules (
  id bigint generated always as identity primary key,
  date text,
  "startTime" text,
  "endTime" text,
  subject text,
  room text,
  "teacherId" text references users(uid),
  "teacherName" text,
  "classGroup" text,
  status text check (status in ('pending', 'confirmed', 'absent', 'vaga')) default 'pending',
  "updatedAt" timestamp default now()
);

create table if not exists labs (
  id text primary key,
  name text
);

create table if not exists lab_bookings (
  id bigint generated always as identity primary key,
  "labId" text references labs(id),
  "teacherId" text references users(uid),
  "teacherName" text,
  date text,
  "startTime" text,
  "endTime" text
);

create table if not exists certificates (
  id bigint generated always as identity primary key,
  "teacherId" text references users(uid),
  "teacherName" text,
  date text,
  reason text,
  status text default 'pending',
  "createdAt" timestamp default now()
);

-- Dados iniciais
insert into labs (id, name) values
  ('info', 'Laboratório de Informática'),
  ('chem', 'Laboratório de Química')
on conflict (id) do nothing;

insert into users (uid, email, "displayName", role) values
  ('admin-1', 'victor.percio.oliveira@escola.pr.gov.br', 'Victor Oliveira', 'admin')
on conflict (uid) do nothing;

-- Libera acesso via API (RLS desabilitado para simplificar a demo/apresentação).
-- Para produção real, o ideal é criar políticas de RLS específicas em vez disso.
alter table users disable row level security;
alter table schedules disable row level security;
alter table labs disable row level security;
alter table lab_bookings disable row level security;
alter table certificates disable row level security;
