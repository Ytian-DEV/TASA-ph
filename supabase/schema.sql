-- =============================================================================
-- Tasa — Board Exam Simulator
-- Normalized 3NF PostgreSQL Schema, Triggers, Strict RLS & Private Storage
-- Target: Supabase (PostgreSQL 15+)
-- =============================================================================

-- 1. Extensions & Private Schema ---------------------------------------------
create extension if not exists pgcrypto;

create schema if not exists private;

-- 2. Shared Timestamp Trigger Function ---------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 3. Tables (3NF Dependency Order) -------------------------------------------

-- 3.1 Exam Boards (Universal PRC Exam Engine Configuration)
create table if not exists public.exam_boards (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  short_name text not null,
  legal_basis text not null,
  description text,
  passing_gwa numeric(5,2) not null default 75.00 check (passing_gwa > 0 and passing_gwa <= 100),
  min_subject_floor numeric(5,2) not null default 50.00 check (min_subject_floor >= 0 and min_subject_floor <= 100),
  total_days smallint not null default 3 check (total_days > 0),
  blocks_per_day smallint not null default 2 check (blocks_per_day > 0),
  toolkit_config jsonb not null default '{"scientific_calculator": true, "scratchpad": true, "periodic_table": false}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.2 User Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'examinee' check (role in ('examinee', 'admin')),
  active_board_id uuid references public.exam_boards(id) on delete set null,
  school_name text,
  target_exam_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.3 Subjects (Belongs to Exam Board)
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.exam_boards(id) on delete cascade,
  code text not null,
  name text not null,
  description text,
  exam_day smallint not null check (exam_day > 0),
  session_block text not null check (session_block in ('AM', 'PM')),
  display_order smallint not null check (display_order > 0),
  item_count integer not null default 100 check (item_count > 0),
  weight_percentage numeric(5,2) not null check (weight_percentage > 0 and weight_percentage <= 100),
  duration_minutes integer not null default 210 check (duration_minutes > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (board_id, code),
  unique (board_id, exam_day, session_block)
);

-- 3.4 Source Documents (Private PDF Metadata & Extracted Reference Text)
create table if not exists public.source_documents (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  scope text not null check (scope in ('admin_reference', 'user_private')),
  title text not null,
  file_name text not null,
  bucket_name text not null check (bucket_name in ('admin-pdfs', 'user-pdfs')),
  storage_path text not null unique,
  file_size_bytes bigint not null check (file_size_bytes >= 0),
  mime_type text not null default 'application/pdf',
  page_count integer check (page_count is null or page_count >= 0),
  extracted_text text,
  extraction_status text not null default 'pending' check (extraction_status in ('pending', 'completed', 'manual_paste', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (scope = 'admin_reference' and bucket_name = 'admin-pdfs')
    or (scope = 'user_private' and bucket_name = 'user-pdfs')
  )
);

-- 3.5 Questions (Original TOS-Aligned MCQs — Public Bank & User Private)
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  source_document_id uuid references public.source_documents(id) on delete set null,
  author_id uuid references public.profiles(id) on delete set null,
  bank_scope text not null default 'public_bank' check (bank_scope in ('public_bank', 'user_private')),
  stem text not null,
  choice_a text not null,
  choice_b text not null,
  choice_c text not null,
  choice_d text not null,
  correct_option char(1) not null check (correct_option in ('A', 'B', 'C', 'D')),
  rationalization text not null,
  tos_topic text,
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (bank_scope = 'public_bank' or author_id is not null)
);

-- 3.6 Exam Attempts (Examinee Board Simulation or Subject Practice Run)
create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  board_id uuid not null references public.exam_boards(id) on delete restrict,
  mode text not null check (mode in ('full_simulation', 'subject_practice')),
  examinee_name text,
  exam_code text,
  booklet_set text not null default 'Set A' check (booklet_set in ('Set A', 'Set B')),
  status text not null default 'admitted' check (status in ('admitted', 'in_progress', 'completed', 'abandoned')),
  computed_gwa numeric(5,2),
  lowest_subject_score numeric(5,2),
  verdict text check (verdict in ('PASSED', 'CONDITIONAL', 'FAILED', 'passed', 'failed_gwa', 'failed_floor', 'failed_both', 'incomplete')),
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.7 Subject Sessions (Individual Timed Sitting Within an Attempt)
create table if not exists public.subject_sessions (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'submitted', 'timed_out')),
  allocated_seconds integer not null check (allocated_seconds > 0),
  remaining_seconds integer not null check (remaining_seconds >= 0),
  total_items integer not null check (total_items >= 0),
  correct_items integer not null default 0 check (correct_items >= 0),
  score_percentage numeric(5,2),
  tab_switches integer not null default 0 check (tab_switches >= 0),
  fullscreen_exits integer not null default 0 check (fullscreen_exits >= 0),
  scratchpad_notes text,
  started_at timestamptz,
  submitted_at timestamptz,
  locked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (attempt_id, subject_id)
);

-- 3.8 Attempt Answers (Per-Item OMR Selection & Grading State)
create table if not exists public.attempt_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.subject_sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete restrict,
  item_number integer not null check (item_number > 0),
  selected_option char(1) check (selected_option is null or selected_option in ('A', 'B', 'C', 'D')),
  is_flagged boolean not null default false,
  is_correct boolean,
  time_spent_sec integer not null default 0 check (time_spent_sec >= 0),
  answered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, question_id),
  unique (session_id, item_number)
);

-- 4. Indexes (Foreign Keys & RLS / Query Predicates) -------------------------
create index if not exists profiles_active_board_id_idx on public.profiles (active_board_id);
create index if not exists profiles_role_idx on public.profiles (role);

create index if not exists subjects_board_id_order_idx on public.subjects (board_id, display_order);

create index if not exists source_documents_subject_id_idx on public.source_documents (subject_id);
create index if not exists source_documents_owner_id_idx on public.source_documents (owner_id);
create index if not exists source_documents_scope_idx on public.source_documents (scope);

create index if not exists questions_subject_scope_status_idx on public.questions (subject_id, bank_scope, status);
create index if not exists questions_source_document_id_idx on public.questions (source_document_id);
create index if not exists questions_author_id_idx on public.questions (author_id);
create index if not exists questions_difficulty_idx on public.questions (difficulty);

create index if not exists exam_attempts_user_id_idx on public.exam_attempts (user_id);
create index if not exists exam_attempts_board_id_idx on public.exam_attempts (board_id);
create index if not exists exam_attempts_user_status_idx on public.exam_attempts (user_id, status);

create index if not exists subject_sessions_attempt_id_idx on public.subject_sessions (attempt_id);
create index if not exists subject_sessions_user_id_idx on public.subject_sessions (user_id);
create index if not exists subject_sessions_subject_id_idx on public.subject_sessions (subject_id);

create index if not exists attempt_answers_session_id_idx on public.attempt_answers (session_id);
create index if not exists attempt_answers_user_id_idx on public.attempt_answers (user_id);
create index if not exists attempt_answers_question_id_idx on public.attempt_answers (question_id);

-- 5. Security & Auth Helper Functions / Triggers -----------------------------

-- Non-exposed RBAC check inside private schema
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke execute on function private.is_admin() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

-- Auto-create profile row when a new auth.users record is created
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  default_board_id uuid;
begin
  select id into default_board_id
  from public.exam_boards
  where code = 'AGLE'
  limit 1;

  insert into public.profiles (id, email, full_name, role, active_board_id)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    'examinee',
    default_board_id
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent authenticated non-admin users from self-escalating profiles.role
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    if (select auth.uid()) is not null and not (select private.is_admin()) then
      raise exception 'Permission denied: only administrators may modify user roles.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_prevent_role_escalation on public.profiles;
create trigger profiles_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- Updated-at triggers on all tables
drop trigger if exists exam_boards_set_updated_at on public.exam_boards;
create trigger exam_boards_set_updated_at
  before update on public.exam_boards
  for each row execute function public.set_updated_at();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists subjects_set_updated_at on public.subjects;
create trigger subjects_set_updated_at
  before update on public.subjects
  for each row execute function public.set_updated_at();

drop trigger if exists source_documents_set_updated_at on public.source_documents;
create trigger source_documents_set_updated_at
  before update on public.source_documents
  for each row execute function public.set_updated_at();

drop trigger if exists questions_set_updated_at on public.questions;
create trigger questions_set_updated_at
  before update on public.questions
  for each row execute function public.set_updated_at();

drop trigger if exists exam_attempts_set_updated_at on public.exam_attempts;
create trigger exam_attempts_set_updated_at
  before update on public.exam_attempts
  for each row execute function public.set_updated_at();

drop trigger if exists subject_sessions_set_updated_at on public.subject_sessions;
create trigger subject_sessions_set_updated_at
  before update on public.subject_sessions
  for each row execute function public.set_updated_at();

drop trigger if exists attempt_answers_set_updated_at on public.attempt_answers;
create trigger attempt_answers_set_updated_at
  before update on public.attempt_answers
  for each row execute function public.set_updated_at();

-- 6. Row-Level Security (Strict Multi-Tenant + Admin RBAC) -------------------

alter table public.exam_boards enable row level security;
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.source_documents enable row level security;
alter table public.questions enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.subject_sessions enable row level security;
alter table public.attempt_answers enable row level security;

-- 6.1 exam_boards (public active catalog read; admin full management)
drop policy if exists "exam_boards_select_active_or_admin" on public.exam_boards;
create policy "exam_boards_select_active_or_admin"
  on public.exam_boards for select
  to anon, authenticated
  using (is_active = true or (select private.is_admin()));

drop policy if exists "exam_boards_admin_insert" on public.exam_boards;
create policy "exam_boards_admin_insert"
  on public.exam_boards for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "exam_boards_admin_update" on public.exam_boards;
create policy "exam_boards_admin_update"
  on public.exam_boards for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "exam_boards_admin_delete" on public.exam_boards;
create policy "exam_boards_admin_delete"
  on public.exam_boards for delete
  to authenticated
  using ((select private.is_admin()));

-- 6.2 subjects (public active catalog read; admin full management)
drop policy if exists "subjects_select_active_or_admin" on public.subjects;
create policy "subjects_select_active_or_admin"
  on public.subjects for select
  to anon, authenticated
  using (is_active = true or (select private.is_admin()));

drop policy if exists "subjects_admin_insert" on public.subjects;
create policy "subjects_admin_insert"
  on public.subjects for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "subjects_admin_update" on public.subjects;
create policy "subjects_admin_update"
  on public.subjects for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "subjects_admin_delete" on public.subjects;
create policy "subjects_admin_delete"
  on public.subjects for delete
  to authenticated
  using ((select private.is_admin()));

-- 6.3 profiles (own profile read/update; admin read/update)
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()));

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id and role = 'examinee');

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()))
  with check ((select auth.uid()) = id or (select private.is_admin()));

-- 6.4 source_documents (admin_reference = admin only; user_private = owner only)
drop policy if exists "source_documents_select_scoped" on public.source_documents;
create policy "source_documents_select_scoped"
  on public.source_documents for select
  to authenticated
  using (
    (scope = 'admin_reference' and (select private.is_admin()))
    or (scope = 'user_private' and owner_id = (select auth.uid()))
  );

drop policy if exists "source_documents_insert_scoped" on public.source_documents;
create policy "source_documents_insert_scoped"
  on public.source_documents for insert
  to authenticated
  with check (
    (scope = 'admin_reference' and (select private.is_admin()) and owner_id = (select auth.uid()))
    or (scope = 'user_private' and owner_id = (select auth.uid()))
  );

drop policy if exists "source_documents_update_scoped" on public.source_documents;
create policy "source_documents_update_scoped"
  on public.source_documents for update
  to authenticated
  using (
    (scope = 'admin_reference' and (select private.is_admin()))
    or (scope = 'user_private' and owner_id = (select auth.uid()))
  )
  with check (
    (scope = 'admin_reference' and (select private.is_admin()))
    or (scope = 'user_private' and owner_id = (select auth.uid()))
  );

drop policy if exists "source_documents_delete_scoped" on public.source_documents;
create policy "source_documents_delete_scoped"
  on public.source_documents for delete
  to authenticated
  using (
    (scope = 'admin_reference' and (select private.is_admin()))
    or (scope = 'user_private' and owner_id = (select auth.uid()))
  );

-- 6.5 questions (published public_bank readable by authenticated; drafts/edits admin-only; user_private owner-only)
drop policy if exists "questions_select_scoped" on public.questions;
create policy "questions_select_scoped"
  on public.questions for select
  to authenticated
  using (
    (bank_scope = 'public_bank' and status = 'published')
    or (bank_scope = 'public_bank' and (select private.is_admin()))
    or (bank_scope = 'user_private' and author_id = (select auth.uid()))
  );

drop policy if exists "questions_insert_scoped" on public.questions;
create policy "questions_insert_scoped"
  on public.questions for insert
  to authenticated
  with check (
    (bank_scope = 'public_bank' and (select private.is_admin()))
    or (bank_scope = 'user_private' and author_id = (select auth.uid()))
  );

drop policy if exists "questions_update_scoped" on public.questions;
create policy "questions_update_scoped"
  on public.questions for update
  to authenticated
  using (
    (bank_scope = 'public_bank' and (select private.is_admin()))
    or (bank_scope = 'user_private' and author_id = (select auth.uid()))
  )
  with check (
    (bank_scope = 'public_bank' and (select private.is_admin()))
    or (bank_scope = 'user_private' and author_id = (select auth.uid()))
  );

drop policy if exists "questions_delete_scoped" on public.questions;
create policy "questions_delete_scoped"
  on public.questions for delete
  to authenticated
  using (
    (bank_scope = 'public_bank' and (select private.is_admin()))
    or (bank_scope = 'user_private' and author_id = (select auth.uid()))
  );

-- 6.6 exam_attempts (examinees own their attempts)
drop policy if exists "exam_attempts_select_own" on public.exam_attempts;
create policy "exam_attempts_select_own"
  on public.exam_attempts for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "exam_attempts_insert_own" on public.exam_attempts;
create policy "exam_attempts_insert_own"
  on public.exam_attempts for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "exam_attempts_update_own" on public.exam_attempts;
create policy "exam_attempts_update_own"
  on public.exam_attempts for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "exam_attempts_delete_own" on public.exam_attempts;
create policy "exam_attempts_delete_own"
  on public.exam_attempts for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- 6.7 subject_sessions (examinees own their sessions)
drop policy if exists "subject_sessions_select_own" on public.subject_sessions;
create policy "subject_sessions_select_own"
  on public.subject_sessions for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "subject_sessions_insert_own" on public.subject_sessions;
create policy "subject_sessions_insert_own"
  on public.subject_sessions for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.exam_attempts ea
      where ea.id = attempt_id and ea.user_id = (select auth.uid())
    )
  );

drop policy if exists "subject_sessions_update_own" on public.subject_sessions;
create policy "subject_sessions_update_own"
  on public.subject_sessions for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "subject_sessions_delete_own" on public.subject_sessions;
create policy "subject_sessions_delete_own"
  on public.subject_sessions for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- 6.8 attempt_answers (examinees own their answers)
drop policy if exists "attempt_answers_select_own" on public.attempt_answers;
create policy "attempt_answers_select_own"
  on public.attempt_answers for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "attempt_answers_insert_own" on public.attempt_answers;
create policy "attempt_answers_insert_own"
  on public.attempt_answers for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.subject_sessions ss
      where ss.id = session_id and ss.user_id = (select auth.uid())
    )
  );

drop policy if exists "attempt_answers_update_own" on public.attempt_answers;
create policy "attempt_answers_update_own"
  on public.attempt_answers for update
  to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.subject_sessions ss
      where ss.id = session_id
        and ss.user_id = (select auth.uid())
        and ss.status = 'in_progress'
    )
  )
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.subject_sessions ss
      where ss.id = session_id
        and ss.user_id = (select auth.uid())
        and ss.status = 'in_progress'
    )
  );

drop policy if exists "attempt_answers_delete_own" on public.attempt_answers;
create policy "attempt_answers_delete_own"
  on public.attempt_answers for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- 7. Private Supabase Storage Buckets & RLS Policies -------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('admin-pdfs', 'admin-pdfs', false, 52428800, array['application/pdf']),
  ('user-pdfs', 'user-pdfs', false, 26214400, array['application/pdf'])
on conflict (id) do update
set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- 7.1 admin-pdfs bucket policies (Admin RBAC only)
drop policy if exists "admin_pdfs_select_admin" on storage.objects;
create policy "admin_pdfs_select_admin"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'admin-pdfs' and (select private.is_admin()));

drop policy if exists "admin_pdfs_insert_admin" on storage.objects;
create policy "admin_pdfs_insert_admin"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'admin-pdfs' and (select private.is_admin()));

drop policy if exists "admin_pdfs_update_admin" on storage.objects;
create policy "admin_pdfs_update_admin"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'admin-pdfs' and (select private.is_admin()))
  with check (bucket_id = 'admin-pdfs' and (select private.is_admin()));

drop policy if exists "admin_pdfs_delete_admin" on storage.objects;
create policy "admin_pdfs_delete_admin"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'admin-pdfs' and (select private.is_admin()));

-- 7.2 user-pdfs bucket policies (Examinee UID-folder isolation)
drop policy if exists "user_pdfs_select_owner" on storage.objects;
create policy "user_pdfs_select_owner"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'user-pdfs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "user_pdfs_insert_owner" on storage.objects;
create policy "user_pdfs_insert_owner"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'user-pdfs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "user_pdfs_update_owner" on storage.objects;
create policy "user_pdfs_update_owner"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'user-pdfs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'user-pdfs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "user_pdfs_delete_owner" on storage.objects;
create policy "user_pdfs_delete_owner"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'user-pdfs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
