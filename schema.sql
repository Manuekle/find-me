-- ============================================================
-- Encuentra — schema Neon (Postgres)
-- Plataforma comunitaria de reencuentro familiar en emergencias.
-- Aviso: plataforma independiente, no reemplaza al RND ni
-- mecanismos oficiales de reporte.
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- Usuarios y roles (RBAC)
-- ------------------------------------------------------------
create table if not exists users (
  id            uuid primary key default gen_random_uuid(),
  email         text unique not null,
  password_hash text not null,
  name          text not null,
  phone_private text,
  role          text not null default 'REPORTER'
                check (role in ('PUBLIC','REPORTER','FAMILY','VERIFIED_HELPER','MODERATOR','ADMIN')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz
);

-- ------------------------------------------------------------
-- Emergencias activas
-- ------------------------------------------------------------
create table if not exists emergencies (
  id                     uuid primary key default gen_random_uuid(),
  slug                   text unique not null,
  name                   text not null,
  kind                   text not null
                         check (kind in ('terremoto','inundacion','deslizamiento','evento_masivo','incendio','otra')),
  description            text,
  affected_municipalities text[] not null default '{}',
  status                 text not null default 'active'
                         check (status in ('active','closed')),
  starts_at              timestamptz not null default now(),
  closed_at              timestamptz,
  created_by             uuid references users(id),
  created_at             timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Casos
-- type: missing | found | safe | information
-- status: searching | found | localized_no_contact | safe | closed
-- verification_status: UNVERIFIED → COMMUNITY_REPORTED →
--                      PARTIALLY_VERIFIED → VERIFIED → RESOLVED
-- ------------------------------------------------------------
create table if not exists cases (
  id                     uuid primary key default gen_random_uuid(),
  case_number            text unique not null,          -- CASE-2026-8F42K
  type                   text not null
                         check (type in ('missing','found','safe','information')),
  status                 text not null default 'searching'
                         check (status in ('searching','found','localized_no_contact','safe','closed')),
  verification_status    text not null default 'UNVERIFIED'
                         check (verification_status in
                           ('UNVERIFIED','COMMUNITY_REPORTED','PARTIALLY_VERIFIED','VERIFIED','RESOLVED')),

  -- persona
  person_name            text not null,
  person_alias           text,
  approx_age             int check (approx_age between 0 and 120),
  sex                    text check (sex in ('F','M','O','') ),
  is_minor               boolean not null default false,
  physical_description   text,
  clothing               text,
  additional_info        text,

  -- ubicación
  municipality           text not null,
  department             text not null,
  last_seen_location     text,          -- descripción, sin coordenadas exactas
  last_contact_at        timestamptz,

  -- reportero / contacto privado
  reporter_user_id       uuid references users(id),
  reporter_name          text not null,
  reporter_phone         text,          -- PRIVADO
  reporter_relation      text,          -- PRIVADO
  official_case_number   text,          -- número de reporte oficial, si existe
  official_entity        text,          -- entidad ante la cual se reportó (si aplica)
  official_verified      boolean not null default false,  -- SOLO true con integración oficial verificable

  emergency_id           uuid references emergencies(id),
  public_share           boolean not null default true,   -- consentimiento de visibilidad pública
  photos_public          boolean not null default true,   -- consentimiento foto pública
  moderation_flag        boolean not null default false,  -- texto con patrones de riesgo (cola de moderación)

  closed_at              timestamptz,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  deleted_at             timestamptz
);

create index if not exists idx_cases_number on cases(case_number);
create index if not exists idx_cases_status on cases(status, verification_status);
create index if not exists idx_cases_person on cases(lower(person_name));
create index if not exists idx_cases_muni on cases(municipality, department);
create index if not exists idx_cases_emergency on cases(emergency_id);

-- ------------------------------------------------------------
-- Familia autorizada (FamilyMember)
-- ------------------------------------------------------------
create table if not exists case_family (
  id         uuid primary key default gen_random_uuid(),
  case_id    uuid not null references cases(id) on delete cascade,
  user_id    uuid not null references users(id) on delete cascade,
  added_by   uuid references users(id),
  notify     boolean not null default true,
  created_at timestamptz not null default now(),
  unique (case_id, user_id)
);

-- ------------------------------------------------------------
-- Contactos privados del caso
-- ------------------------------------------------------------
create table if not exists case_contacts (
  id           uuid primary key default gen_random_uuid(),
  case_id      uuid not null references cases(id) on delete cascade,
  contact_name text not null,
  phone        text,
  relationship text,
  is_primary   boolean not null default false,
  created_at   timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Fotos (persona / evidencia)
-- ------------------------------------------------------------
create table if not exists photos (
  id         uuid primary key default gen_random_uuid(),
  case_id    uuid not null references cases(id) on delete cascade,
  url        text not null,
  kind       text not null default 'person' check (kind in ('person','evidence')),
  is_public  boolean not null default true,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Códigos QR — token NUNCA en claro en DB, solo hash + prefijo
-- ------------------------------------------------------------
create table if not exists qr_codes (
  id           uuid primary key default gen_random_uuid(),
  case_id      uuid not null references cases(id) on delete cascade,
  token_hash   text unique not null,          -- sha256(token)
  token_cipher text,                          -- AES-256-GCM(token) con AUTH_SECRET; solo owner/moderador descifra
  token_prefix text not null,                 -- 4 chars visibles para logs/UX
  state        text not null default 'active'
               check (state in ('active','suspended','revoked','expired')),
  expires_at   timestamptz,
  created_by   uuid references users(id),
  created_at   timestamptz not null default now()
);

create index if not exists idx_qr_hash on qr_codes(token_hash);

-- ------------------------------------------------------------
-- Escaneos de QR (trazabilidad)
-- ------------------------------------------------------------
create table if not exists qr_scans (
  id           uuid primary key default gen_random_uuid(),
  qr_id        uuid references qr_codes(id),
  case_id      uuid references cases(id),
  token_prefix text not null,
  result       text not null check (result in
               ('ok','not_found','expired','suspended','revoked','reported')),
  approximate_city text,
  ip_hash      text,
  created_at   timestamptz not null default now()
);

create index if not exists idx_scans_qr on qr_scans(qr_id, created_at desc);

-- ------------------------------------------------------------
-- Evidencia ciudadana ("tengo información") — siempre moderada
-- ------------------------------------------------------------
create table if not exists evidence (
  id                 uuid primary key default gen_random_uuid(),
  case_id            uuid not null references cases(id) on delete cascade,
  reporter_user_id   uuid references users(id),
  reporter_name      text,
  is_anonymous       boolean not null default false,
  where_seen         text,
  seen_at            timestamptz,
  municipality       text,
  description        text not null,
  photo_url          text,
  moderation_status  text not null default 'pending'
                     check (moderation_status in ('pending','approved','rejected')),
  moderation_note    text,
  moderated_by       uuid references users(id),
  moderated_at       timestamptz,
  created_at         timestamptz not null default now()
);

create index if not exists idx_evidence_case on evidence(case_id);
create index if not exists idx_evidence_mod on evidence(moderation_status);

-- ------------------------------------------------------------
-- Verificaciones (historial del nivel de verificación)
-- ------------------------------------------------------------
create table if not exists verification_events (
  id            uuid primary key default gen_random_uuid(),
  case_id       uuid not null references cases(id) on delete cascade,
  from_status   text not null,
  to_status     text not null,
  actor_user_id uuid references users(id),
  actor_role    text not null,
  evidence_note text,
  created_at    timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Coincidencias (matching) — IA propone, humano decide
-- ------------------------------------------------------------
create table if not exists matches (
  id            uuid primary key default gen_random_uuid(),
  case_a_id     uuid not null references cases(id) on delete cascade,
  case_b_id     uuid not null references cases(id) on delete cascade,
  score         int not null check (score between 0 and 100),
  reasons       jsonb not null default '[]',
  status        text not null default 'pending'
                check (status in ('pending','confirmed','rejected')),
  reviewed_by   uuid references users(id),
  reviewed_at   timestamptz,
  reviewed_note text,
  created_by    uuid references users(id),
  created_at    timestamptz not null default now(),
  unique (case_a_id, case_b_id)
);

create index if not exists idx_matches_status on matches(status, score desc);

-- ------------------------------------------------------------
-- Notificaciones (in-app; email via proveedor configurable)
-- ------------------------------------------------------------
create table if not exists notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  case_id    uuid references cases(id) on delete cascade,
  kind       text not null,
  title      text not null,
  body       text not null,          -- sin datos sensibles completos
  read_at    timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifs_user on notifications(user_id, read_at, created_at desc);

-- ------------------------------------------------------------
-- Push (esqueleto; envío real requiere proveedor web-push)
-- ------------------------------------------------------------
create table if not exists push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  endpoint   text unique not null,
  keys       jsonb not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Auditoría append-only (trigger bloquea UPDATE/DELETE)
-- ------------------------------------------------------------
create table if not exists audit_log (
  id           uuid primary key default gen_random_uuid(),
  actor_user_id uuid references users(id),
  actor_role   text,
  action       text not null,
  entity       text not null,
  entity_id    uuid,
  before       jsonb,
  after        jsonb,
  ip_hash      text,
  created_at   timestamptz not null default now()
);

create index if not exists idx_audit_entity on audit_log(entity, entity_id, created_at desc);

create or replace function forbid_audit_change() returns trigger as $$
begin
  raise exception 'audit_log es append-only: no se permite modificar o eliminar registros';
end;
$$ language plpgsql;

drop trigger if exists trg_audit_append_only on audit_log;
create trigger trg_audit_append_only
  before update or delete on audit_log
  for each row execute function forbid_audit_change();

-- ------------------------------------------------------------
-- Consentimientos (Ley 1581 de 2012)
-- ------------------------------------------------------------
create table if not exists consents (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  purpose    text not null,
  scope      jsonb not null default '{}',
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);

-- ------------------------------------------------------------
-- Integración institucional futura (tabla vacía, sin invenciones)
-- ------------------------------------------------------------
create table if not exists external_case_refs (
  id                uuid primary key default gen_random_uuid(),
  case_id           uuid not null references cases(id) on delete cascade,
  institution       text not null,     -- Medicina Legal, Fiscalía, Policía, Cruz Roja...
  reference_number  text not null,
  verified          boolean not null default false,
  created_at        timestamptz not null default now()
);

create table if not exists organizations (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  kind       text not null,
  verified   boolean not null default false,
  contact    text,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Configuración (avisos, banners)
-- ------------------------------------------------------------
create table if not exists settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- updated_at automático
-- ------------------------------------------------------------
create or replace function touch_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_cases_touch on cases;
create trigger trg_cases_touch before update on cases
  for each row execute function touch_updated_at();

drop trigger if exists trg_users_touch on users;
create trigger trg_users_touch before update on users
  for each row execute function touch_updated_at();

-- ------------------------------------------------------------
-- Seed base
-- ------------------------------------------------------------
insert into settings(key, value) values
  ('site_notice', '{"text":""}'),
  ('rnd_notice',  '{"text":"Esta plataforma es independiente y no reemplaza los mecanismos oficiales de reporte de personas desaparecidas."}')
on conflict (key) do nothing;
