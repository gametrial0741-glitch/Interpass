# InterPass

Study-abroad news and tools for Thai international-school students, parents and teachers. Spec: `PROJECT_BRIEF.md` (handoff of 20 Nov 2026).

## Layout

| Folder | What |
|---|---|
| `prototype/index.html` | Single-file prototype — UI and behaviour reference |
| `data/*.json` | Content. `hub.json`, `editorial.json` and `events.json` (`id`, `opens`) were extracted from the prototype; `schools.SAMPLE.json` is fake data |
| `assets/` | Logos and favicon |
| `web/` | The site: Next.js 15 (App Router) + TypeScript + Tailwind v4 |

## Run

```bash
cd web && npm install && npm run dev   # http://localhost:3000
```

Set `NEXT_PUBLIC_SITE_URL` in production so the sitemap, robots.txt and canonical URLs use the real domain.

## Status

Done (English-only site, brief §15):
- Routes: `/`, `/country/[uk|us|sg|nz|au|cn]`, `/news/[slug]`, `/explore`, `/me`, `/editorial-policy`, `/install`, `/book`; SSG + 1-hour ISR
- News home: countdown ticker, country tabs, year-group filter, lead/side/row/category layout and ordering per brief, story/source stats, country "at a glance" box
- Sidebar: editor's picks, next deadline, passport stamps (Full Passport badge), weekly missions + bonus stamp, weekly news quiz
- Story page: byline + fact-checked date, over-2-months warning, glossary, Listen (Web Speech), 30-second summary, corrections, share (LINE/Facebook/copy), sources, save, stamp on read, `img`/`imgAlt`/`imgCredit` support, NewsArticle JSON-LD
- Calendar with follow and application-window % bar; summer camps from `data/camps.json` with country/age/budget filters
- Motion from brief §14 (stamp drop, confetti, quiz pop/shake, row-in, scroll reveal, entry stamp), all off under `prefers-reduced-motion`
- New logo and navy/orange tokens; indexable (`robots.txt`, `sitemap.xml`), web app manifest

Not yet (needs a backend or a decision):
- Sign-in with Google/email, and storing stamps/follows/saved per account — state is in `localStorage` behind `web/src/lib/store.ts`
- Forms that send data (booking, camp advice, ask a counsellor) — `/book` is a holding page; no form collects contact details until it can deliver them and say who receives them (PDPA, brief §13.1)
- Operator statement on the editorial policy page (brief §13.1)
- Tools, Parents, Alumni stories, boarding schools (phase 2–3; working UI is in the prototype)
- Full PWA (offline), email deadline reminders (phase 2)

## Where to plug in a backend

- `web/src/lib/content.ts` — stories, events, camps (swap for CMS / Supabase)
- `web/src/lib/store.ts` — per-user state (swap for `Stamp`, `Follow`, `Saved` tables, brief §5)
