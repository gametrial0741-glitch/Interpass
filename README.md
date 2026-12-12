# InterPass

Study-abroad news and tools for Thai international-school students, parents and teachers. Spec: `PROJECT_BRIEF.md` (handoff of 20 Nov 2026). Latest handoff: `HANDOFF.md`. Deploy: `DEPLOY.md`.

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

> Current state, deploy steps and open items: **`HANDOFF.md`** (12 Dec 2026). The list below is from the first build.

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

- `web/src/lib/content.ts` — stories, events, camps (stories already come from Supabase when it is set up)
- `web/src/lib/store.ts` — per-user state (swap for `Stamp`, `Follow`, `Saved` tables, brief §5)

## Admin (`/admin`)

Post list with **+ New post** (creates a draft; its URL can be changed until it leaves draft) and an **Edit** button per story: change status (draft / review / published), text, sources, and the photo (upload, or pick a file already in the Drive images folder). A photo can't be saved without alt text, credit and licence.

- Login: shared password in `ADMIN_PASSWORD` (see `web/.env.example`). Without it the admin is switched off.
- Storage, chosen automatically:
  - **Supabase** when `SUPABASE_URL` and `SUPABASE_SECRET_KEY` are set: a `posts` table and a public `post-images` bucket (create both with `supabase/schema.sql`). An empty table is filled from `data/posts.json` on the first save. This is the live setup (see `DEPLOY.md`).
  - **Google Drive** when `DRIVE_POSTS_FILE_ID`, `DRIVE_IMAGES_FOLDER_ID` and Google credentials are set: `posts.json` and photos live in Drive. Use this on Vercel (its disk is read-only).
  - **Repo files** otherwise: `data/posts.json` and `data/uploads/`. Commit these after editing.
- Photos are always served from our domain at `/api/img/<id>`; in Drive mode only image files inside the images folder are served.
- Saving clears the page cache, with no rebuild. On a Node host the change shows within seconds; on Cloudflare (no shared tag cache) pages refresh every 5 minutes, so allow up to 5 minutes.

### Connecting Google Drive (personal Gmail)
One-time setup in Google Cloud (about 10 minutes):
1. Go to console.cloud.google.com → create a project (e.g. "InterPass").
2. **APIs & Services → Library** → enable **Google Drive API**.
3. **OAuth consent screen** (Google Auth Platform): User type **External**, app name "InterPass admin", your Gmail as support and developer contact. Add the scope `.../auth/drive`.
4. Under **Audience**, press **Publish app** (status *In production*). In *Testing* mode Google expires the refresh token after 7 days, and the site would stop saving. The app stays "unverified"; that's fine for your own account: on the sign-in screen choose *Advanced → Go to InterPass admin*.
5. **Credentials → Create credentials → OAuth client ID**, type **Web application**. Under *Authorized redirect URIs* add `https://<your-domain>/admin/google/callback` (and `http://localhost:3000/admin/google/callback` for local testing).
6. Put the client ID and secret in the site settings as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, and redeploy.

Then in the site:
7. Open `/admin` → **Connect Google Drive** → sign in with the Gmail account → allow.
8. The site creates an **InterPass** folder in that Drive with `posts.json` (copied from the current stories) and a **photos** folder, and shows three values: `GOOGLE_REFRESH_TOKEN`, `DRIVE_POSTS_FILE_ID`, `DRIVE_IMAGES_FOLDER_ID`. Add them to the site settings and redeploy. The admin header then shows "Saving to Google Drive".

Notes:
- To add photos by hand, drop them into the **photos** folder, then in Edit choose "Use a file already in the Drive images folder" and paste the file's link. Files outside that folder are never served.
- The refresh token gives full access to that Drive: keep it only in the host's secret settings. To revoke it, go to myaccount.google.com/permissions.
- Photos uploaded while in repo mode (`data/uploads/`) are not moved to Drive automatically; re-upload them.
- (Google Workspace alternative: a service account plus a Shared Drive, via `GOOGLE_SERVICE_ACCOUNT_JSON`.)
