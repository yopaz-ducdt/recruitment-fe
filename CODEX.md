# CODEX.md - OpenAI Codex CLI Guidelines for `recruitment-fe`

> **Note**: This document provides operational guidelines and constraints for **OpenAI Codex CLI**, Codex agents, and related AI developer tools working on `recruitment-fe`. All developers and agents must adhere strictly to these rules. For full specifications, consult [`AGENTS.md`](file:///home/ducdt/Other/recruitment-fe/AGENTS.md).

---

## 1. Mandatory Language Standards & Git Workflow

- **Strict English Only**: All source code, identifiers (functions, variables, components, interfaces), inline comments, JSDoc annotations, Git commit messages, and PR descriptions MUST be written in English.
- **Branching & PR Policy**:
  - **NEVER commit directly to `main`**. All changes must be developed on a dedicated branch (`feat/<name>`, `fix/<name>`, `chore/<name>`).
  - Open a Pull Request (PR) for review and approval before merging into `main`.
- **Git Commit Messages**: Use English **Conventional Commits**:
  - `feat(scope): concise description`
  - `fix(scope): concise description`
  - `ui(scope): styling or token updates`
  - `refactor(scope): code reorganization`
  - `chore(scope): build, dependency, or config updates`

---

## 2. Tech Stack & Environment

- **Core**: React 19 (`^19.3.x`), TypeScript (`~6.0.x`), Vite 8 (`^8.3.x`).
- **Styling**: Tailwind CSS v4 (`^4.3.x`) via `@tailwindcss/vite`.
  > **Important**: Do NOT create `tailwind.config.js`. Use CSS theme variables (`@theme`) directly in `src/index.css`.
  - Use the semantic color utilities defined there (`bg-primary`, `text-ink`, `border-line`, etc.), not repeated arbitrary hex values.
  - Use Tailwind v4 utility names such as `bg-linear-to-r`, `shadow-xs`, `backdrop-blur-xs`, and `outline-hidden`; use opacity modifiers such as `bg-primary/10`.
- **Routing**: `react-router-dom` v7 (`^7.18.x`).
- **Data Fetching & Server State**: `@tanstack/react-query` v5 (`^5.108.x`).
  - Always use v5 object syntax: `useQuery({ queryKey, queryFn })`. Legacy v4 callbacks (`onSuccess`, `onError` in `useQuery`) are deprecated and forbidden.
- **HTTP Client**: `axios` (`^1.21.x`).
- **API Mocking**: `msw` v3 (`^3.0.x`).
- **Linter**: ESLint 10 + Flat Config (`eslint.config.js`).

---

## 3. Directory Layout Conventions (`src/`)

Maintain strict adherence to the project architecture:

```text
src/
├── assets/             # Static graphics, SVG icons, brand assets
├── components/
│   ├── ui/             # Atomic UI primitives (Button, Input, Modal, Badge, Table, Card, Select, Toast)
│   └── common/         # Composite elements (Navbar, Sidebar, Footer, ProtectedRoute, LoadingSpinner)
├── layouts/            # 4 Core layout wrappers:
│   ├── AuthLayout.tsx          # Login, Register, Forgot Password
│   ├── CandidateLayout.tsx     # Candidate workspace (Job search, Resumes, Applications)
│   ├── RecruiterLayout.tsx     # Recruiter workspace (Dashboard, Job posting, Applicant pipeline)
│   └── AdminLayout.tsx         # Admin dashboard (Company verification, Job approval)
├── pages/              # Domain views (auth, candidate, recruiter, admin)
├── services/           # API integration layer:
│   ├── apiClient.ts    # Central Axios instance with Bearer auth & 401 refresh token interceptor
│   └── *Api.ts         # Domain API services (auth, company, job, resume, application)
├── hooks/              # Custom reusable hooks (useAuth, useDebounce, useJobFilters)
├── types/              # TypeScript interfaces, DTOs, API response wrappers
├── context/            # React contexts (AuthContext, ThemeContext)
├── router/             # Route configurations & Route Guards
├── index.css           # Global stylesheet & Tailwind CSS v4 theme tokens
└── main.tsx            # Application entry point
```

### Import Paths
- Use `@/` for imports across directories under `src/`; it resolves to the `src` directory.
- Keep `./` imports for same-directory modules and nearby siblings.
- Keep the alias mapping synchronized in `tsconfig.app.json` and `vite.config.ts`.

---

## 4. UI/UX Design System

Use the shared tokens in `src/index.css` and primitives in `src/components/ui` as the implementation source of truth (see the [UI/UX design system](https://github.com/yopaz-ducdt/recruitment-docs/blob/main/docs/ui_ux_design_system.md)). Stitch's **Intelligent Precision Talent Architecture** screens are visual references only, not pixel-perfect specifications.

- **Typography**: Font family `Inter` with `line-height >= 1.4`. Apply `tabular-nums` for all numbers, salaries, percentages, and AI matching scores.
- **Color Palette**:
  - Primary (Royal Tech Blue): `#1D4ED8` (`blue-700`) — Primary actions, verified badges.
  - AI (Deep Teal): `#0D9488` — AI parsing highlights and skill-fit badges.
  - Cyan Accent: `#06B6D4` — AI accents and progress.
  - Canvas / Surface: `#F6F8FC` / `#FFFFFF`.
  - Status: Success `#059669`, Warning `#D97706`, Danger `#DC2626`.
- **Shared primitives**: Reuse `Button`, `Input`, `Card`, `Badge`, `Spinner`, and `Skeleton` from `@/components/ui`.

---

## 5. API Contracts & Authentication Rules

- **Zero Hallucination Policy**: Strictly align all request/response DTOs with [API specifications](https://github.com/yopaz-ducdt/recruitment-docs/blob/main/docs/api_specifications.md) and `docs/FRONTEND_DEVELOPMENT_GUIDE.md`. Never invent non-existent fields.
- **Centralized Client**: All requests MUST use `src/services/apiClient.ts` (Vite proxies `/api` to `http://localhost:8080`).
- **JWT Handling**:
  - Automatically append `Authorization: Bearer <accessToken>`.
  - Handle `401 Unauthorized` via Axios response interceptor: invoke `POST /api/auth/refresh` using stored `refreshToken`, retry original request. If refresh fails, clear session and redirect to `/login`.
- **Phase 1 Registration Scope**: Registration payload contains only `{ email, password, role }` (`CANDIDATE` or `RECRUITER`). Profile details belong to post-login onboarding.

---

## 6. Code Verification Commands

Before completing any task, Codex must verify:

```bash
# 1. Run ESLint check (must pass with zero errors/warnings)
npm run lint

# 2. Run TypeScript build check
npm run build
```

---

## 7. Cross References

- Full Multi-Agent Guidelines: [`AGENTS.md`](file:///home/ducdt/Other/recruitment-fe/AGENTS.md)
- Claude Code Rules: [`CLAUDE.md`](file:///home/ducdt/Other/recruitment-fe/CLAUDE.md)
- Cursor Rules: [`.cursorrules`](file:///home/ducdt/Other/recruitment-fe/.cursorrules)
- Frontend Development Guide: [`docs/FRONTEND_DEVELOPMENT_GUIDE.md`](file:///home/ducdt/Other/recruitment-fe/docs/FRONTEND_DEVELOPMENT_GUIDE.md)
- Backend API Specifications: [API specifications](https://github.com/yopaz-ducdt/recruitment-docs/blob/main/docs/api_specifications.md)
