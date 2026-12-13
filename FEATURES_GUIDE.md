# CampusCare (Carepath Campus Connect) — Comprehensive Feature & Presentation Guide

> **Purpose of this document:** A complete, codebase-verified guide to every feature, architectural pattern, and unique differentiator in **CampusCare**, formatted so you can both **understand the system deeply** and **build PowerPoint (PPT) slides and speaker scripts** directly from it.

---

## 1. Executive Summary (For Slide 1–2)

**CampusCare** is a full-stack university student support and case-management portal built with **TanStack Start** (React 19 SSR), **Supabase** (PostgreSQL + RLS + RPCs), and **Lovable AI Gateway**.

### The Core Problem It Solves
Students facing academic stress, financial issues, housing problems, career questions, or personal crises often do not know **which university department to contact**, hesitate to share sensitive details, or get lost between disconnected offices. Meanwhile, university staff need a structured way to triage cases, manage appointments without double-booking, keep internal notes private, and publish vetted self-help guidance.

### The CampusCare Solution
1. **Guided Entry:** An empathetic AI assistant (with voice input & read-aloud) helps students articulate their concern and suggests a support category and department—**without auto-submitting anything**.
2. **Safety-First Triage:** Immediate detection of self-harm or danger phrases bypasses routine queues and directs the user to urgent human support.
3. **End-to-End Connected Workflow:** Students, support staff, and administrators operate on connected records (requests, status timelines, appointments, notifications, knowledge base, and analytics) inside an **isolated, cookie-backed demonstration sandbox**.

---

## 2. Highlighted Important & Unique Features (Key Differentiators for Your PPT)

If you want to stand out in a presentation or demo Q&A, highlight these **7 signature innovations** implemented directly in the codebase:

| # | Unique / Important Feature | Why It Matters | Where It Lives |
| :--- | :--- | :--- | :--- |
| **1** | **Safety-First Urgent Bypass (Client + Server + AI)** | Self-harm and immediate-danger phrases are detected via `isUrgent()` in the AI assistant, the request form UI, **and** the server action layer. Urgent concerns are **blocked from entering routine queues** and routed straight to `/urgent`, with truthful disclaimers that the app does not monitor safety or dispatch emergency services. | `src/lib/campus.ts`, `src/lib/campus.functions.ts`, `src/lib/campus.server.ts`, `src/routes/urgent.tsx` |
| **2** | **Human-in-the-Loop Consent Before Referral** | Unlike chatbots that silently file tickets, the AI assistant keeps conversations private. Students must review/edit the suggested category, carry a draft to `/new-request`, and **explicitly check a consent box** before any details are shared with staff. | `src/routes/assistant.tsx`, `src/routes/new-request.tsx` |
| **3** | **Dual-Mode AI + Resilient Fallback** | Supports **Live AI** (`openai/gpt-6.1-sol` via `@lovable.dev/ai-gateway`, grounded on published workspace articles & departments, capped under 180 words) **and** a clearly labelled **Rule-Based Demo** mode. If the AI gateway fails, the user's message is preserved and the UI offers the rule-based fallback. | `src/lib/campus.functions.ts`, `src/routes/assistant.tsx` |
| **4** | **Race-Free Browser Voice Input & Read-Aloud** | Wraps browser `SpeechRecognition` (`startVoiceInput`) to preserve existing typed drafts, rebuild interim transcripts without duplicating words, enforce a 3,000-char cap, translate browser mic errors into plain instructions, and detach callbacks on failure or navigation. Includes `speechSynthesis` read-aloud with mute control. | `src/lib/voice-input.ts`, `src/routes/assistant.tsx` |
| **5** | **Per-Visitor Isolated Cloud Demo Sandbox** | Each visitor gets an isolated workspace in Postgres seeded via `create_campus_demo` and identified by an **HTTP-only cookie (`campus-demo`)** whose token is **SHA-256 hashed** (`token_hash`) on the server. Switching between Student, Staff, and Admin roles lets presenters demo the full multi-role lifecycle on the same live records without affecting other visitors. | `src/lib/campus.server.ts`, `drizzle/migrations/0000_campuscare_demo.sql` |
| **6** | **Strict Role-Based Privacy Enforcement** | When in Student mode, the server **never queries `demo_notes`** (private internal staff notes), filters out unpublished/archived articles, and filters requests/appointments/notifications to the active student (`alex`), hiding other students' cases (e.g., Sam Rivera's `CC-2026-004`). | `src/lib/campus.server.ts` |
| **7** | **Double-Lock Appointment Slot Integrity** | Slot availability is validated both in UI/shared rules (`canBook`: weekdays only, within 30 days, 5 fixed slots) **and** enforced at the Postgres level with a **partial unique index** (`demo_appointments_slot_idx`) that prevents double-booking while automatically freeing slots when an appointment is `Cancelled` or `Completed`. | `src/lib/campus.ts`, `drizzle/migrations/0000_campuscare_demo.sql` |

---

## 3. Deep Dive Into Every Feature (Module by Module)

### 3.1 Role-Based Workspace & Navigation Shell
- **Files:** `src/routes/__root.tsx`, `src/components/campus/context.tsx`, `src/components/campus/shell.tsx`, `src/styles.css`
- **How it works:**
  - Every page is a TanStack Start file route rendered inside `<CampusProvider>` and `<CampusShell>`.
  - **Three Demo Roles:**
    - **Student Demo (`student`):** Sees *Dashboard, AI assistant, Support services, Knowledge base, Book an appointment, My requests, Notifications, Urgent support, My profile*.
    - **Staff Demo (`staff`):** Sees *Overview, Manage cases, Appointments, Departments, Knowledge base, Urgent support, Settings & profile*.
    - **Administrator Demo (`admin`):** Adds **Analytics** (`/analytics`), **Article Publish/Archive** governance (`/knowledge`), and **Department & Routing Editing** (`/services`).
  - **Global Search & Status Indicators:** Topbar search routes directly to `/knowledge?q=...`; notification bell and sidebar badge display live unread counts; a persistent top **Demo Workspace** ribbon clearly labels the sandbox.
  - **Responsive University Portal UI:** Built with semantic `oklch` design tokens in `src/styles.css`, collapsible mobile drawer navigation with scrim overlay, and `prefers-reduced-motion` support.

---

### 3.2 Role-Adaptive Dashboard (`/`)
- **File:** `src/routes/index.tsx`
- **Student View:**
  - Welcome hero panel with primary CTAs (*Talk to AI assistant*, *Submit a request*) and a 3-step *Your Support Process* guide (*1. Describe your concern → 2. Confirm the appropriate department → 3. Track updates in My requests*).
  - **4 Live KPI Cards:** Active requests, Pending review, Upcoming appointments, Resolved requests.
  - **8-Category Support Directory Grid:** Quick-links directly into `/services?category=<index>`.
  - **Recent Requests Table** (top 3), **Next Appointment Card**, **University Guidance** (top 2 published articles), and **Urgent Support Card**.
- **Staff / Admin View:**
  - Switches headings, actions, and KPI cards to operational metrics (*Incoming requests*, *Awaiting review*, *In progress*, *Resolved requests*), *Incoming support requests*, and *Appointment requests*.

---

### 3.3 AI Support Assistant & Voice Accessibility (`/assistant`)
- **Files:** `src/routes/assistant.tsx`, `src/lib/campus.functions.ts`, `src/lib/voice-input.ts`, `src/lib/campus.ts`
- **Key Capabilities:**
  1. **Starter Prompts & Multi-Turn Chat:** 6 quick-start prompts (academic support, stress, financial assistance, hostel issue, speak to someone, career guidance) plus free-form Markdown chat responses.
  2. **Two Selectable Modes:**
     - **Live AI Assistant (`mode: 'live'`):** Streams output server-side via `@lovable.dev/ai-gateway` (`openai/gpt-6.1-sol`) with low reasoning effort, grounded in the workspace's published knowledge articles and department list. System instructions enforce: no medical diagnosis, no replacing professionals, no promising emergency monitoring, no auto-submission, concise replies (<180 words), and demonstration-data boundaries.
     - **Rule-Based Demo (`mode: 'demo'`):** Deterministic fallback powered by `categorize()` + matching published knowledge base article steps, clearly labelled *"Not a live AI model"*.
  3. **Smart Keyword Categorization (`categorize()`):** Maps text into 8 support categories (0–7), notably routing phrases like *"feeling stressed because of academic pressure"* to **Mental Health & Counselling (0)** before general **Academic Support (1)**.
  4. **Side-Panel Recommendation & Editable Referral:** Displays the suggested category (editable dropdown), recommended department, and up to 3 related published articles. Clicking **"Review and submit request"** saves the user's messages and category into `CampusProvider` draft state and navigates to `/new-request`.
  5. **Browser Voice Dictation (`startVoiceInput`):**
     - Verifies `window.isSecureContext` and `SpeechRecognition` / `webkitSpeechRecognition` availability.
     - Appends speech cleanly to any existing typed text (`base`), replaces interim transcripts without duplication, stops automatically above 3,000 characters, and cleans up listeners on unmount/error.
     - Provides clear user guidance for `not-allowed`, `audio-capture`, `no-speech`, `network`, and `language-not-supported` errors.
  6. **Read-Aloud (TTS):** Uses `window.speechSynthesis` to read assistant replies aloud (stripping Markdown `*`/`#` characters) with a persistent mute/unmute toggle.

---

### 3.4 Consent-Driven Support Request Submission (`/new-request`)
- **File:** `src/routes/new-request.tsx`, `src/lib/campus.ts`, `src/lib/campus.server.ts`
- **How it works:**
  - Pre-fills `concern` and `category` if the student came from `/assistant`.
  - Automatically displays the mapped **Recommended Department** and its description.
  - **Live Danger Guardrail:** Typing urgent/self-harm keywords immediately hides the consent checkbox, disables submission, and renders a red danger alert linking to `/urgent`. Server-side `act()` also rejects urgent concerns.
  - **Department-Category Verification:** Server-side `act()` checks `demo_departments` to verify the chosen department matches the confirmed category before calling `campus_demo_action`.
  - **Auto-Numbering & Timeline Seeding:** Postgres generates sequential ticket IDs (`CC-2026-001`, `CC-2026-002`, ...), inserts the initial `Submitted` timeline entry in `demo_updates`, and creates a student notification in `demo_notifications`.

---

### 3.5 Case Tracking, Staff Triage & Private Notes (`/requests`, `/cases`, `/request/$id`)
- **Files:** `src/routes/requests.tsx`, `src/routes/cases.tsx`, `src/routes/request.$id.tsx`
- **Student (`My requests` — `/requests`):** Search by title or request ID (`CC-2026-...`), filter by status (`Submitted`, `Under Review`, `Assigned`, `In Progress`, `Resolved`).
- **Staff / Admin (`Manage cases` — `/cases`):** Full case table with search (ID, student name, title) and filters by **status**, **category**, and **priority** (`Low`, `Medium`, `High`, `Urgent`), plus KPI cards (*Total incoming*, *Unassigned*, *In progress*, *Resolved*).
- **Request Detail & Timeline (`/request/$id`):**
  - Displays full concern text, assigned department, staff member, priority, request number, and a 5-stage visual progress timeline (`Submitted → Under Review → Assigned → In Progress → Resolved`) plus chronological team updates and linked department appointments.
  - **Staff Case Management Form:** Staff/Admin can update status, reassign department (auto-updating the default staff member), assign specific staff, set priority, post a **Student-visible update** (mandatory), and optionally log an **Internal note (private)** stored in `demo_notes`.
  - **Privacy Guarantee:** Private staff notes are rendered only for `staff`/`admin` and are **stripped at the server query layer** whenever `role === 'student'`.

---

### 3.6 Appointment Scheduling & Management (`/appointments`)
- **Files:** `src/routes/appointments.tsx`, `src/lib/campus.ts`, `src/lib/campus.server.ts`
- **Booking Rules (`canBook`):**
  - **Window:** Today up to 30 days ahead.
  - **Days:** Weekdays only (Monday–Friday; Saturday/Sunday disabled).
  - **Fixed Slots:** `9:00 AM`, `10:00 AM`, `11:00 AM`, `2:00 PM`, `3:00 PM`.
  - **Formats:** `In person` or `Online`.
  - **Conflict Prevention:** Already-booked slots for that department on that date appear crossed-out (`disabled`). If a slot's status becomes `Cancelled` or `Completed`, the slot is automatically released for re-booking—both in `canBook()` and in Postgres via the partial unique index `demo_appointments_slot_idx`.
- **Staff / Admin Actions:** Approve pending appointments, reschedule (date + time, also validated against conflicts), cancel, or mark approved appointments as completed—automatically generating student notifications.

---

### 3.7 Support Services Directory & Department Routing (`/services`)
- **File:** `src/routes/services.tsx`
- **12 Pre-Seeded University Departments** across the 8 support categories:
  1. *Counselling Services* (Mental Health & Counselling)
  2. *Academic Advising* (Academic Support)
  3. *Financial Aid* (Financial Assistance)
  4. *Hostel Administration* (Hostel & Accommodation)
  5. *Student Welfare* (Personal & Social Support)
  6. *Career Services* (Career Guidance)
  7. *Disability Support* (Disability & Accessibility)
  8. *International Student Support* (Other Student Services)
  9. *Medical Services* (Other Student Services)
  10. *Anti-Ragging and Student Safety* (Other Student Services)
  11. *Student Affairs* (Other Student Services)
  12. *General Administration* (Other Student Services)
- **Features:** Keyword search, category filter, one-click *"Request an appointment"* pre-selecting that department, and **Admin Editing** to update department name, description, routing category, location, lead staff, email, and phone.

---

### 3.8 Knowledge Base & Publication Governance (`/knowledge`, `/article/$id`)
- **Files:** `src/routes/knowledge.tsx`, `src/routes/article.$id.tsx`
- **Student Experience:** Searchable, category-filterable self-help articles showing step-by-step action lists, mapped department contact details, related articles, and a direct CTA to `/new-request`.
- **Staff & Admin Workflow:**
  - **Staff & Admin** can author new anonymized guidance articles (`Create article`), which enter the workspace with status `Pending Review` (hidden from students).
  - **Admin only** can **Approve and publish** (`Published`) or **Archive article** (`Archived`).

---

### 3.9 Notifications, Analytics, Urgent Support & Profile
- **Notifications (`/notifications` — `src/routes/notifications.tsx`):** Lists appointment and request updates without exposing sensitive concern details in previews; links directly to `/request/$id` or `/appointments`; supports *Mark all as read*.
- **Analytics (`/analytics` — `src/routes/analytics.tsx`):** Admin-only insights dashboard displaying 4 KPI cards and 4 distribution bar charts (*Requests by support category*, *Department workload* for open cases, *Appointment statuses*, *Request trends by date*).
- **Urgent Human Support (`/urgent` — `src/routes/urgent.tsx`):** Always-accessible safety page with clear emergency instructions, explicit disclaimer that CampusCare does not monitor safety or contact emergency services, and clearly labelled fictional demo contacts.
- **Profile & Demo Reset (`/profile` — `src/routes/profile.tsx`):** Allows editing the demo profile (`name`, `email`, `course`, `year`) and performing a two-step confirmed **Reset demo data** (`switchRole(role, true)`), creating a fresh isolated workspace from `demo_templates`.

---

## 4. End-to-End Architecture & Data Flow (For Technical Slides)

```mermaid
flowchart LR
    UI["TanStack Start Routes<br/>(__root + CampusProvider + CampusShell)"] -->|"Server Functions<br/>(campus.functions.ts)"| Server["Server Logic<br/>(campus.server.ts)"]
    UI -->|"askAssistant()"| AI["@lovable.dev/ai-gateway<br/>(openai/gpt-6.1-sol)"]
    UI -->|"SpeechRecognition / TTS"| Voice["Browser Voice Adapter<br/>(voice-input.ts)"]
    Server -->|"service_role + SHA-256 cookie hash"| DB["Supabase PostgreSQL<br/>(RLS + create_campus_demo / campus_demo_action)"]
```

### Key Security & Reliability Decisions
- **Zero Client Secrets:** `supabaseAdmin` (`client.server.ts`) and `LOVABLE_API_KEY` are only loaded inside server-side handlers (`campus.server.ts` / `campus.functions.ts`).
- **Opaque Cookie + Hashed Lookup:** `campus-demo` cookie stores a 2x-UUID token; Postgres only stores its `SHA-256` hex hash (`token_hash`) and expires sessions after 7 days.
- **Transactional Integrity:** Multi-table updates (e.g., updating `demo_requests` + appending `demo_updates` + optional `demo_notes` + inserting `demo_notifications`) execute inside a single PL/pgSQL transaction (`campus_demo_action`).
- **Automated Unit Tests (`src/test/`):**
  - `campus-rules.test.ts`: Tests keyword categorization, urgent danger detection, appointment slot constraints/release, and Zod schema validation.
  - `voice-input.test.ts`: Tests the speech lifecycle with an injectable `SpeechEngine` mock (draft preservation, no duplicate interim words, 3,000-char cutoff, error cleanup, unmount disposal).
  - `app-routing.test.tsx`: Verifies route matching against `routeTree.gen.ts`.

---

## 5. Ready-to-Use PowerPoint (PPT) Slide Deck Blueprint

Use this **10-slide structure** to present CampusCare clearly in 5–10 minutes:

### Slide 1: Title Slide
- **Title:** CampusCare — Connected University Student Support Portal
- **Subtitle:** Guided AI Triage, Consent-Driven Referrals, and Multi-Role Case Management
- **Visual:** App logo / screenshot of the Student Dashboard (`/`).

### Slide 2: Problem Statement
- **Bullets:**
  - Students struggle to identify which of 12+ campus offices handles overlapping issues (e.g., exam stress vs. academic advising).
  - Fear of oversharing or losing privacy discourages early help-seeking.
  - Staff lack a unified view across requests, appointments, private case notes, and self-help guides.

### Slide 3: Solution Overview & User Roles
- **3 Pillars:**
  1. **Students:** AI assistant + voice input, 8-category directory, consent-based requests, live timeline, appointment booking.
  2. **Support Staff:** Case triage, department/staff assignment, student updates + private internal notes, appointment approvals, article drafting.
  3. **Administrators:** Department & routing configuration, knowledge base publishing governance, live workspace analytics.

### Slide 4: Unique Feature #1 — Safety-First & Consent-Driven AI Assistant
- **Talking Points:**
  - Dual-mode design: **Live AI** (`openai/gpt-6.1-sol` grounded on approved articles) + **Rule-Based Demo** fallback.
  - **Immediate Danger Bypass:** Self-harm/crisis language blocks routine request submission and routes immediately to Urgent Human Support (`/urgent`).
  - **Privacy by Design:** Chat is never auto-submitted; students review/edit the category and explicitly confirm before sharing.
  - **Accessible Voice Input:** Built-in browser speech-to-text (preserves drafts, prevents duplicates) and read-aloud.

### Slide 5: Unique Feature #2 — Connected Request Lifecycle & Staff Privacy
- **Talking Points:**
  - Sequential tracking (`CC-2026-XXX`) with a 5-step status timeline (`Submitted` → `Resolved`).
  - Staff can post **student-visible updates** and **private internal notes** in one transactional save.
  - **Server-enforced isolation:** Student queries never receive private staff notes or other students' records.

### Slide 6: Unique Feature #3 — Conflict-Free Appointment Scheduling
- **Talking Points:**
  - Enforces university rules: weekdays only, 30-day booking window, 5 daily slots, Online or In-person.
  - **Database-level guarantee:** Postgres partial unique index blocks double-booking while automatically freeing `Cancelled` or `Completed` slots.

### Slide 7: Knowledge Base Governance & Support Directory
- **Talking Points:**
  - **12 Departments** mapped across **8 Support Categories** with admin-editable routing.
  - **Editorial Workflow:** Staff draft anonymized articles (`Pending Review`) → Admins `Publish` or `Archive` before students see them.

### Slide 8: Live Admin Analytics & Operational Visibility
- **Talking Points:**
  - Real-time KPIs and breakdowns by category, open department workload, appointment status, and daily request trends.
  - Transparently labelled as demonstration data.

### Slide 9: Technical Architecture & Security Highlights
- **Bullets:**
  - **Frontend / SSR:** TanStack Start + React 19 + TanStack Router & Query + Tailwind v4 (`oklch` tokens).
  - **Backend / DB:** Supabase PostgreSQL with RLS + PL/pgSQL RPCs (`campus_demo_action`).
  - **Sandbox Isolation:** Per-visitor HTTP-only cookie hashed with SHA-256 (`demo_workspaces`), enabling safe multi-role demos on live persisted data.
  - **Testing:** Vitest unit suites for triage rules, slot validation, routing, and injectable voice engine lifecycle.

### Slide 10: Live Demo Flow (Suggested Walkthrough Order)
1. Start as **Student** on `/` → open **AI Assistant** (`/assistant`) and test a stress/academic prompt (or mic input).
2. Show the **Safety Bypass** (test urgent phrasing or visit `/urgent`), then proceed with a normal referral to `/new-request` and check the consent box.
3. Book a weekday slot in `/appointments`.
4. Switch top-right role selector to **Staff Demo** → open `/cases` and `/request/$id` → post a student update + private internal note; approve the appointment.
5. Switch back to **Student Demo** → show notification badge, updated timeline, and verify private staff notes are hidden.
6. Switch to **Administrator Demo** → publish a draft article in `/knowledge` and show live charts in `/analytics`.

---

## 6. Quick Q&A Cheat Sheet (For Presentation Defense)

- **Q: Is the AI diagnosing students or replacing counsellors?**
  - **A:** No. Both the system prompt and UI explicitly state that guidance is general information—not a diagnosis or professional advice—and students must confirm any referral.
- **Q: What happens if a student types an emergency/self-harm message?**
  - **A:** `isUrgent()` intercepts it in the assistant, the request form, and the server action layer. It refuses routine queueing and directs the user to `/urgent` with immediate human emergency guidance.
- **Q: How do you prevent one demo visitor from seeing another visitor's data?**
  - **A:** Each visitor receives a unique random token in an HTTP-only `campus-demo` cookie; only its SHA-256 hash is stored in `demo_workspaces`, and all tables scope queries and RPC mutations by `workspace_id`.
- **Q: How do you guarantee two students can't book the same appointment slot simultaneously?**
  - **A:** Client/server rules (`canBook`) check availability first, and PostgreSQL enforces a partial unique index (`demo_appointments_slot_idx`) on active appointments (`status NOT IN ('Cancelled', 'Completed')`).
