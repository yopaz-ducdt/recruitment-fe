# Phase 6 slice — Job search & detail (TopCV style)

Status: FE-only slice with mocked job data. `recruitment-be` still has no job endpoints, so
`src/services/jobApi.ts` keeps `USE_FAKE_DATA = true` and answers the contract documented in
`recruitment-docs/docs/api_specifications.md` (UC-27, UC-28, UC-34).

## Source to local map

| TopCV source | Local route | Files |
| --- | --- | --- |
| `/viec-lam` (job search) | `/jobs` | `src/pages/candidate/JobList.tsx` |
| `/job/<slug>-<id>` (job detail) | `/jobs/:jobId` | `src/pages/candidate/JobDetail.tsx` |
| Apply modal | inline in detail page | `JobDetail.tsx` → `ApplyCard` |

Shared pieces live in `src/components/jobs/`: `JobSearchBar`, `JobFilterSidebar`,
`JobResultToolbar`, `JobCard`, `CompanyLogo`, `Pagination`, `FilterDrawer`, `FilterGroup`, `icons`.

## Measured values reused from TopCV CSS

Read from `static.topcv.vn/v4/css/components/desktop/job-new/index.min.*.css` (not eyeballed):

- Job card: `border-radius:16px`, white background, 1px transparent border, grid
  `80px 1fr` with `logo / info` on row 1 and `tag` row spanning the info column.
  Hover: `background:#f2fbf6; border:1px solid #00b14f; box-shadow:0 2px 8px rgba(0,0,0,.06)`.
- Logo tile: `80px`, `border-radius:10px`, `border:1px solid #ececec`, `object-fit:contain`.
- Job title: 15px / 600 / `#263a4d`, 2-line clamp.
- Company name: 13px / 500 / `#7f878f`, 1-line clamp.
- Tag pill: `background:#edeff0; border-radius:333px; color:#263a4d; font-size:12px; padding:4px 10px`.
- Salary: green `#00b14f`, 14px / 600.
- Tag chips use `#edeff0` for neutral, `#f4f5f5` for skills, blue `#e8f3ff/#0b6bcb` for remote/hybrid.

## Interaction rules

- Search state lives in the URL (`q`, `category`, `location`, `salaryMin`, `exp`, `type`, `mode`,
  `sort`, `page`) through `useJobFilters`, so a search is shareable and back/forward works.
- Sorting: `RELEVANT` (match score), `RECENT` (published date), `SALARY_DESC`.
- Mobile filter panel is a left drawer (`< lg`); desktop shows a sticky `280px` sidebar.
- Saved jobs use `localStorage` (`useSavedJobs`) as a preview of Phase 9 until
  `/api/candidate/saved-jobs` exists.

## Not reproduced

TopCV promo banners, Pro upsell, cookie dialog, floating support widget, live keyword
autocomplete, and the salary/`Lọc nâng cao` mega-filter. Only the search + detail visual
language and the functional filters above are implemented.
