# TopCV style brief

Source: https://www.topcv.vn/ (homepage HTML + `static.topcv.vn/v4/css/app.min.*.css`, `.../desktop/welcome.min.*.css`). Values below are read from those stylesheets, not eyeballed.

## Palette

| Role | Value | Evidence |
| --- | --- | --- |
| Brand primary | `#00b14f` | `.btn-primary{background:#00b14f}`, 146 occurrences |
| Primary hover | `#3ba769` | `.btn-primary:hover` |
| Primary strong | `#009643` | darker green heading accents |
| Green border/accent | `#33c172` | `.btn-navigation`, `--border-image` |
| Light green accent | `#15bf61` / `#01d660` | stats and labels |
| Primary soft | `#e5f7ed` / `#f2fbf6` | soft green fills |
| Ink | `#212f3f` | primary text (`.header .title`) |
| Ink alt | `#263a4d` | headings, icons |
| Muted | `#7f878f` | secondary text |
| Muted light | `#b3b8bd` / `#dee0e2` | disabled, placeholders |
| Line | `#e9eaec` | navbar bottom border |
| Line alt | `#e6e7e8` / `#f4f5f5` | form borders, header divider |
| Surface | `#ffffff` | `.navbar{background:#fff}` |
| Surface muted | `#f2f4f5` | `.btn-clear:hover`, chips |
| Canvas | `#f4f5f5` / `#f3f5f7` | page blocks |
| Danger | `#e74c3c` / `#bf2a1d` | `.form-control.is-invalid` |
| Warning | `#eb7d10` | `.label-warning` |
| Brand gradient | `#008060 → #2bab60` | `#section-header` hero |

Typography: `Inter, sans-serif` on `body` and `.navbar`. Weights 400/500/600/700. Sizes used: 32/24/20/18/16/15/14/13/12.

## Shape and elevation

- Buttons: `height:40px`, `border-radius:4px` (base `.btn`), `font-size:14px`, `font-weight:600`, `letter-spacing:.175px`, `padding:0 16px`.
- Search CTA: `border-radius:100px`, `height:44px`.
- Job card: `border-radius:10px`, `border:1px solid transparent`, `box-shadow:0 2px 6px 0 rgba(0,0,0,.04)`.
- Floating panel (category list): `border-radius:16px`, `box-shadow:0 4px 16px 0 rgba(0,0,0,.1)`.
- Inputs: `.form-control{height:40px;border-radius:2px}`.
- Navbar: white, `border-bottom:1px solid #e9eaec`, `position:sticky`, brand logo 72px.

## Components

- `.btn-primary`: green fill, white text, hover `#3ba769`.
- `.btn-outline-primary`: white fill, `1px solid #00b14f`, green text, hover `rgba(229,247,237,.5)`.
- Salary text: `#00b14f`, 14px/600.
- Section title: `#00b14f`, 32px/700, centered.
- Chips/badges: `#f4f5f5` background, `#212f3f` text, `radius:4px`, 12px/500.
- VIP tag: `#0078ff` fill, white text, pill.

## Not reproduced

Live search autocomplete, category dropdown contents, ad banners, cookie dialog, floating support widget. Only the visual language is applied to the existing recruitment app.

## Job market sections (homepage)

Both blocks follow TopCV's real markup, with **fake data until the backend ships** (`src/services/marketApi.ts`, `USE_FAKE_DATA`).

- `header-content_work-market`: `linear-gradient(88.81deg, #08413b 6.37%, #209159 66.46%)`, `border-radius:16px`, padding `22px 24px 18px`, title text `#fff` with numbers in `#57d991`, trend arrows in the same green.
- Illustration `toppy_unemployed.png` and the "Xem thêm" corner button are not reproduced.
- Category panel (`header-content_category-family`): white, `border-radius:16px`, `box-shadow:0 4px 16px rgba(0,0,0,.1)`, `width:328px`. Rebuilt as the "Top ngành nghề nổi bật" list.

### Homepage blocks confirmed from the rendered page

TopCV's homepage has, in order: featured jobs, Pro brands, **"Thị trường việc làm hôm nay <date>"** with four counters (Việc làm mới nhất / Việc làm mới 24h / Việc làm đang tuyển / Công ty đang tuyển), "Trạm Việc Làm", **"Top ngành nghề nổi bật"**, then CV/psychometric tool promos.

- The "Tăng trưởng cơ hội việc làm" and "Nhu cầu tuyển dụng theo ngành" charts are rendered client-side from `get-job-opportunity-growth` and `get-recruitment-demand`, which Cloudflare blocks from direct HTTP. Only their visual language is reproduced: brand-green line/area chart and donut with a green ramp (`#00b14f`, `#15bf61`, `#57d991`, `#9ce8bf`, `#d5f5e3`).
- Implementation: `OpportunityGrowthChart` (SVG area + line, dashed gridlines, ringed data points) and `RecruitmentDemandChart` (SVG donut with legend) in `src/components/common/`.
- Layout note: the banner, growth chart and demand donut share **one card**; the card's header strip keeps the work-market gradient.

## Hero banner

- Headline shortened to TopCV's promise: "Tạo CV, Tìm việc làm, Tuyển dụng hiệu quả".
- Search bar follows `#frm-search-job .group-search`: white `border-radius:6px`, `height:44px`, inner search item `height:44px` with `gap:8px`, divider `linear-gradient(0deg,#fff,#dadada 50.45%,#fff)` 1px, location item `border-radius:34px` hover `#f2f4f5`, placeholder `#7f878f` 14px/400, CTA `border-radius:100px` `height:44px` green.
- The search form is presentational for now (`JobSearchForm`); it does not submit anywhere.



