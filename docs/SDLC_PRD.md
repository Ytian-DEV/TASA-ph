# Tasa — Board Exam Simulator
## Software Development Life Cycle (SDLC) & Product Requirements Document (PRD)

**Document Version:** 1.0 (Sprint 1 — v0.1 Foundation)  
**Primary Branch Target:** `develop`  
**Flagship Launch Board:** Licensure Examination for Agriculturists (AgLE / LEA — Republic Act No. 12215)  
**Architecture Paradigm:** Database-Driven Universal PRC Exam Engine  

> **Mandatory Legal Notice:** Independent practice simulator. Not affiliated with, endorsed by, or connected to the Professional Regulation Commission (PRC). Results are for practice purposes only.

---

## Phase 1: Vision, Branding & Positioning

### 1.1 Product Vision
**Tasa** (*Tagalog: to sharpen*) is an independent, distraction-free Philippine licensure examination simulator engineered to replicate the **exact mental stamina, time pressure, procedural flow, and grading mathematics** of Professional Regulation Commission (PRC) board examinations.

Most review apps optimize for gamified streaks, flashcards, and dopamine loops—habits that break down during a real 3-day, 6-subject, 3.5-hour-per-sitting licensure marathon. Tasa trains examinees under realistic exam conditions: structured admission verification, sequential day/session pacing, OMR-style navigation, approved digital toolkits (scientific calculator and scratchpad), and official GWA + minimum subject floor adjudication.

### 1.2 Brand Identity & Tone
- **Name:** Tasa — Board Exam Simulator
- **Voice:** Calm, precise, academic, disciplined, non-promotional.
- **Visual System:** *iOS 26 Midnight Liquid Glass* — deep neutral obsidian canvas (`#0B0D12`), solid low-glare reading surfaces (`#13161F` / `#181C26`), restrained steel-blue accents (`#3B6EA5`), and translucent Liquid Glass reserved exclusively for floating HUD bars, top navigation, and the OMR drawer.
- **Strict Non-Affiliation:** Tasa never displays official PRC seals, crests, or government branding, and surfaces its non-affiliation disclaimer on the Landing Page, Auth screens, Dashboard, Admission Screen, and Rating Slip.

---

## Phase 2: Universal PRC Exam Engine Architecture

### 2.1 Zero-Hardcoding Principle
All licensure board parameters live in PostgreSQL (`public.exam_boards` and `public.subjects`), allowing Tasa to launch with **AgLE (RA 12215)** and expand to **LET, PNLE (Nursing), CE, CPALE, and Criminology (CLE)** via database seed scripts without modifying application logic.

### 2.2 Configurable Engine Primitives
| Parameter | Storage Location | Purpose |
|---|---|---|
| Board Identity & Legal Basis | `exam_boards.code`, `name`, `legal_basis` | Dynamic titles, rules summary, and Rating Slip header |
| Passing GWA Threshold | `exam_boards.passing_gwa` | Overall weighted average required to pass (e.g., `75.00%`) |
| Minimum Subject Floor | `exam_boards.min_subject_floor` | Disqualification threshold per subject (e.g., `50.00%`) |
| Multi-Day Schedule | `exam_boards.total_days`, `blocks_per_day` | Controls Day 1..N Morning/Afternoon session progression |
| Approved Toolkits | `exam_boards.toolkit_config` (`jsonb`) | Toggles `{ scientific_calculator, scratchpad, periodic_table }` per board |
| Subject Weights & Timing | `subjects.weight_percentage`, `item_count`, `duration_minutes` | Governs GWA calculation, item generation, and countdown timer |

### 2.3 Multi-Board Scalability Matrix (Future Seeds)
- **AgLE / LEA (RA 12215)** — 3 days, 6 subjects, `16.67%` equal weight, `75.00%` GWA, `50.00%` floor.
- **CPALE** — 3 days, 6 subjects, equal weight, `75.00%` GWA, `65.00%` conditional/floor rules.
- **LET (Secondary / Elementary)** — 1 day, weighted GenEd / ProfEd / Specialization blocks (`20% / 40% / 40%`).
- **CE / ECE / ME** — Multi-day uneven subject weights (e.g., `30% / 35% / 35%`).

---

## Phase 3: Flagship Domain Specification — AgLE / LEA (RA 12215)

Pursuant to **Republic Act No. 12215 (Philippine Agriculturists Act)** and the Professional Regulatory Board of Agriculture Table of Specifications (TOS):

### 3.1 Grading & Adjudication Rules
- **Passing General Weighted Average (GWA):** `>= 75.00%`
- **Minimum Subject Floor:** `>= 50.00%` in **every** individual subject.
- **Verdict Outcomes:**
  - `passed`: `GWA >= 75.00%` AND `MIN(subject_score) >= 50.00%`
  - `failed_floor`: `GWA >= 75.00%` BUT at least one subject `< 50.00%`
  - `failed_gwa`: `GWA < 75.00%` AND all subjects `>= 50.00%`
  - `failed_both`: `GWA < 75.00%` AND at least one subject `< 50.00%`

### 3.2 Three-Day Schedule & Subject Blueprint
| Day | Block | Code | Subject | Items | Weight | Duration |
|---|---|---|---|---|---|---|
| Day 1 | AM | `CROP_SCI` | Crop Science | 100 | 16.67% | 210 mins (3h 30m) |
| Day 1 | PM | `ANIM_SCI` | Animal Science | 100 | 16.67% | 210 mins (3h 30m) |
| Day 2 | AM | `SOIL_SCI` | Soil Science | 100 | 16.67% | 210 mins (3h 30m) |
| Day 2 | PM | `CROP_PROT` | Crop Protection | 100 | 16.67% | 210 mins (3h 30m) |
| Day 3 | AM | `AGRI_ECON` | Agricultural Economics, Agribusiness & Agri-entrepreneurship | 100 | 16.67% | 210 mins (3h 30m) |
| Day 3 | PM | `AGRI_EXT` | Agricultural Extension and Communication | 100 | 16.67% | 210 mins (3h 30m) |
| **Total** | **6 Blocks** | — | **Full Board Simulation** | **600** | **100.00%** | **21 Hours** |

### 3.3 Approved AgLE Toolkits
- `scientific_calculator`: `true` (non-programmable scientific calculator modal inside runner)
- `scratchpad`: `true` (per-session scratchpad persisted to `subject_sessions.scratchpad_notes`)
- `periodic_table`: `false`

---

## Phase 4: Functional Requirements

### 4.1 Authentication & RBAC (Sprint 1 — v0.1)
- **FR-1.1:** Email/Password sign-up & login plus Google and GitHub OAuth via Supabase Auth (PKCE flow).
- **FR-1.2:** Automatic `public.profiles` provisioning via Postgres trigger (`handle_new_user`) defaulting `role = 'examinee'` and `active_board_id = AGLE`.
- **FR-1.3:** Privilege escalation guard (`prevent_role_escalation` trigger) blocking examinees from mutating `profiles.role` via client API calls.
- **FR-1.4:** Next.js middleware protecting `/dashboard`, `/exam/*`, and `/admin/*`, redirecting unauthenticated requests to `/login`.

### 4.2 Examinee Dashboard (Sprint 1 — v0.1)
- **FR-2.1:** Display active board configuration (AgLE — RA 12215), passing GWA, minimum subject floor, and enabled toolkits.
- **FR-2.2:** Display 3-Day, 6-Subject grid grouped by Day 1–3 (AM/PM) with item count, weight, duration, and live published question availability.
- **FR-2.3:** Provide CTAs for **Start Board Simulation** (`/exam/admission`), **Subject Practice** (`/exam/practice`), and conditional **Admin Studio** link (`/admin`) visible only to `role = 'admin'`.

### 4.3 Admin Question & PDF Studio (Sprint 1 — v0.1)
- **FR-3.1:** Strictly enforce `profiles.role = 'admin'` in both server layout/API routes and Supabase RLS. Non-admins receive a clean Unauthorized state.
- **FR-3.2:** **Private Subject PDF Manager:** Upload reference PDFs (<= 50 MB) per subject to private Storage bucket `admin-pdfs`; extract text server-side (`unpdf`) with resilient `manual_paste` fallback for scanned PDFs; search and edit extracted text side-by-side.
- **FR-3.3:** **Side-by-Side Question Builder:** Author original TOS-aligned MCQs (Stem, Choices A–D, Correct Option, Rationalization, TOS Topic, Difficulty, Draft/Published status, optional linked Source Document).
- **FR-3.4:** **JSON / CSV Bulk Importer:** Parse, validate against `zod` schemas, preview row errors, and batch-insert questions for rapid subject bank loading.
- **FR-3.5:** **Question Bank Manager (`/admin/questions`):** Search, filter by Subject / Difficulty / Status, inline edit, toggle Draft <-> Published, and delete.

### 4.4 Timed Exam Runner & Toolkits (Sprint 2 — v0.2)
- **FR-4.1:** Admission screen verifying examinee profile, board schedule, and PRC disclaimer before creating `exam_attempts` and `subject_sessions`.
- **FR-4.2:** Distraction-free Timed Exam Runner with persistent countdown timer (`remaining_seconds`), OMR item grid drawer (unanswered, answered, flagged), keyboard shortcuts (`1–4` / `A–D`, `F` flag, `N/P` navigate), scientific calculator, and scratchpad.
- **FR-4.3:** Auto-save answers to `attempt_answers` with optimistic UI and resilience against page reloads.

### 4.5 Grading, Rating Slip & Analytics (Sprint 3 — v0.3)
- **FR-5.1:** Official-style **Rating Slip** computing exact GWA, lowest subject score, and adjudication verdict (`passed`, `failed_floor`, `failed_gwa`, `failed_both`).
- **FR-5.2:** Subject-level & TOS-topic diagnostic breakdown plus full post-exam rationalization review.

### 4.6 User Private PDF & Personal Vault (Sprint 4 — v0.4)
- **FR-6.1:** Multi-tenant private `user-pdfs` bucket (`<user_id>/...`) allowing examinees to upload personal review materials and author `user_private` practice questions isolated strictly by `author_id = auth.uid()`.

---

## Phase 5: Non-Functional Requirements & Design System

### 5.1 "iOS 26 Midnight Liquid Glass" Design Rules
- **Eye-Fatigue Mitigation:** 3.5-hour sittings demand matte dark reading surfaces (`#0B0D12` canvas, `#13161F` cards, `#181C26` inputs) and crisp neutral typography (`Inter` + `JetBrains Mono` with `tabular-nums` on timers, item numbers, weights, and scores).
- **Surface Discipline:** `backdrop-blur-md bg-[#0B0D12]/75 border-white/10` is permitted **only** on floating HUD elements, top/bottom navbars, and the OMR drawer.
- **Anti-AI Visual Guardrails:** Zero neon hues, zero purple/cyan gradients, zero glowing or animated gradient buttons, zero sparkle/magic icons, and zero noisy mesh backgrounds.

### 5.2 Performance, Reliability & Accessibility
- Server-rendered initial loads with minimal client JavaScript on non-interactive views.
- Database queries backed by indexes on all foreign keys and RLS filter columns (`user_id`, `subject_id`, `status`, `bank_scope`).
- WCAG AA contrast ratios (`#F3F5F8` primary text on `#13161F` surfaces, `#9AA3B2` secondary text).

---

## Phase 6: Data Model & Security Architecture

### 6.1 Normalized 3NF PostgreSQL Schema (`supabase/schema.sql`)
1. `public.exam_boards` — Board rules, passing thresholds, schedule dimensions, toolkit JSONB.
2. `public.profiles` — User identity linked to `auth.users(id)`, role (`examinee` | `admin`), active board.
3. `public.subjects` — Board subjects, day/AM-PM slot, item counts, weights, durations.
4. `public.source_documents` — Metadata and extracted text for `admin_reference` (`admin-pdfs`) and `user_private` (`user-pdfs`) PDFs.
5. `public.questions` — Original MCQs scoped to `public_bank` or `user_private`, with `draft` / `published` workflow.
6. `public.exam_attempts` — Examinee simulation/practice runs, computed GWA, lowest subject score, verdict.
7. `public.subject_sessions` — Per-subject timer state, scratchpad notes, and scored outcomes.
8. `public.attempt_answers` — Per-item examinee selection, flag state, and graded correctness.

### 6.2 Row-Level Security (RLS) & Private Storage
- RLS enabled on all 8 tables in `public`.
- `private.is_admin()` helper (`SECURITY DEFINER`, `SET search_path = ''`) stored in non-exposed `private` schema.
- All user-owned policies wrap `auth.uid()` in `(select auth.uid())` for Postgres InitPlan caching and specify `TO authenticated`.
- Both `admin-pdfs` and `user-pdfs` buckets enforce `public = false` with strict `storage.objects` policies (`SELECT`, `INSERT`, `UPDATE`, `DELETE`).

---

## Phase 7: Legal, Copyright & Regulatory Compliance

1. **RA 8293 (Intellectual Property Code of the Philippines):**
   - Never redistribute third-party review PDFs or scanned books publicly. All uploaded PDFs reside in `public = false` private Storage buckets (`admin-pdfs` for admin reference only; `user-pdfs` isolated to the uploader's UID folder).
   - Questions in `public_bank` must be original, TOS-aligned items authored or vetted by admins, never verbatim copies of copyrighted review manuals.
2. **PRC Resolution No. 2008-462 & Anti-Impersonation:**
   - Never display the official PRC seal, logo, or claim official endorsement.
   - Display the mandatory non-affiliation disclaimer on Landing, Auth, Dashboard, Admission, and Rating Slip screens.
3. **RA 10173 (Data Privacy Act of 2012):**
   - Strict multi-tenant RLS prevents cross-user leakage of profiles, exam attempts, private notes, or personal PDFs.

---

## Phase 8: Monetization & Go-To-Market (GTM)

- **Tier 1 — Freemium Access:** Free account registration with diagnostic subject mini-sets and board rules simulator.
- **Tier 2 — Review Season Pass:** One-time seasonal unlock per board cycle (e.g., 6-month AgLE review pass) granting full 600-item timed board simulations, full TOS analytics, and private PDF vault quota.
- **Tier 3 — Review Center B2B Licensing:** Cohort dashboards and custom private question banks for university agriculture departments and accredited review centers.

---

## Phase 9: 4-Sprint Delivery Roadmap

| Sprint | Version | Scope |
|---|---|---|
| **Sprint 1 (Current)** | **v0.1** | Git flow, SDLC PRD, 3NF Schema + RLS + Private Buckets, AgLE (RA 12215) Seed, Next.js Midnight Liquid Glass Shell, Supabase Auth + OAuth, Examinee Dashboard, Admin PDF & Question Studio + Bulk Importer |
| **Sprint 2** | **v0.2** | Admission Screen workflow, Full Timed Exam Runner (210-min countdown, OMR drawer, keyboard navigation, Scientific Calculator, Scratchpad, Subject Practice runner) |
| **Sprint 3** | **v0.3** | Automated Grading Engine, Official-style Rating Slip (GWA + 50% Floor Adjudication), TOS Topic Diagnostic Analytics, Post-Exam Rationalization Review |
| **Sprint 4** | **v0.4** | User Private Vault (`user-pdfs`), Personal Question Authoring (`user_private`), Multi-board expansion seeds (LET, CPALE, PNLE) |
