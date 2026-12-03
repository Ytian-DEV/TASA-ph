-- =============================================================================
-- Tasa — Board Exam Simulator
-- Migration 002: Sprint 2 Admission, Proctor Guardrails, Timing & Locking
-- Safe & idempotent for existing Sprint 1 databases.
-- =============================================================================

-- 1. exam_attempts: Admission metadata & RA 12215 verdict labels --------------
alter table public.exam_attempts
  add column if not exists examinee_name text,
  add column if not exists exam_code text,
  add column if not exists booklet_set text not null default 'Set A';

alter table public.exam_attempts
  drop constraint if exists exam_attempts_booklet_set_check;

alter table public.exam_attempts
  add constraint exam_attempts_booklet_set_check
  check (booklet_set in ('Set A', 'Set B'));

alter table public.exam_attempts
  drop constraint if exists exam_attempts_verdict_check;

alter table public.exam_attempts
  add constraint exam_attempts_verdict_check
  check (
    verdict is null
    or verdict in (
      'PASSED',
      'CONDITIONAL',
      'FAILED',
      'passed',
      'failed_gwa',
      'failed_floor',
      'failed_both',
      'incomplete'
    )
  );

create index if not exists exam_attempts_exam_code_idx
  on public.exam_attempts (exam_code);

-- 2. subject_sessions: Proctor tracking & subject locking --------------------
alter table public.subject_sessions
  add column if not exists tab_switches integer not null default 0,
  add column if not exists fullscreen_exits integer not null default 0,
  add column if not exists locked_at timestamptz;

alter table public.subject_sessions
  drop constraint if exists subject_sessions_tab_switches_check;

alter table public.subject_sessions
  add constraint subject_sessions_tab_switches_check
  check (tab_switches >= 0);

alter table public.subject_sessions
  drop constraint if exists subject_sessions_fullscreen_exits_check;

alter table public.subject_sessions
  add constraint subject_sessions_fullscreen_exits_check
  check (fullscreen_exits >= 0);

-- 3. attempt_answers: Per-question time tracking -----------------------------
alter table public.attempt_answers
  add column if not exists time_spent_sec integer not null default 0;

alter table public.attempt_answers
  drop constraint if exists attempt_answers_time_spent_sec_check;

alter table public.attempt_answers
  add constraint attempt_answers_time_spent_sec_check
  check (time_spent_sec >= 0);

-- 4. Tighten RLS on attempt_answers to enforce DB-level subject locking ------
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
