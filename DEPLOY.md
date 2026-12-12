# Deploying InterPass

The site runs on **Cloudflare Workers** (built with the OpenNext adapter). Stories and story photos are stored in **Supabase**. Everything else (careers, timeline data, camps and so on) is in `data/` and is built into the site.

## 1. Supabase (stories and photos)

1. Create a project at supabase.com. Singapore is the closest region to Thailand.
2. Open **SQL Editor → New query**, paste the whole of `supabase/schema.sql`, and click **Run**. This creates:
   - the `posts` table, with row-level security on and no public access;
   - the public `post-images` bucket.
3. Under **Project Settings → API Keys**, copy two values:
   - **Project URL** (`https://<ref>.supabase.co`). This is `SUPABASE_URL`.
   - A **secret key** (`sb_secret_…`; create one if none is listed). This is `SUPABASE_SECRET_KEY`.

   The secret key can read and write everything. Keep it out of chat, code and any `NEXT_PUBLIC_` variable.

You don't need to import any stories. The table starts empty, and the site shows the stories bundled from `data/posts.json` until then. The first save in `/admin` copies all of them into Supabase.

## 2. Cloudflare (the website)

1. Go to **Workers & Pages → Create → Import a repository**, then pick `krittinrj-del/interpass`.
2. Fill in the settings:

   | Setting | Value |
   |---|---|
   | Project / Worker name | `interpass` (must match `name` in `web/wrangler.jsonc`) |
   | Root directory | `web` |
   | Build command | `npx opennextjs-cloudflare build` |
   | Deploy command | `npx opennextjs-cloudflare deploy` |

3. Under **Build variables**, add one value:
   - `NEXT_PUBLIC_SITE_URL`: the site's address, for example `https://interpass.<your-subdomain>.workers.dev` or your own domain.

   It is baked in at build time, so set it here, and change it and redeploy if the address changes.
4. Deploy once.
5. Then open **Settings → Variables and Secrets** and add these runtime values as **Secret**:

   | Name | Value |
   |---|---|
   | `ADMIN_PASSWORD` | a long passphrase for `/admin` |
   | `ADMIN_SECRET` | any long random string (change it to log everyone out) |
   | `SUPABASE_URL` | from step 1 |
   | `SUPABASE_SECRET_KEY` | from step 1 |

6. Click **Deploy** again so the secrets take effect.
7. Open `/admin`. The header should say **Saving to Supabase**.

Every push to `master` builds and deploys automatically.

### Page cache

Cached pages (home, news, country) are kept in an R2 bucket, `interpass-opennext-cache`. The deploy command creates the bucket if it is missing.

If the deploy fails with an R2 error, open **R2 Object Storage** in the dashboard once to switch R2 on (the free allowance is enough), or create a bucket with that name yourself, then retry.

Pages refresh every 5 minutes, so a published edit appears within 5 minutes.

### Limits worth knowing

- **Worker size:** the gzipped Worker is about 1.5 MB, under the 3 MB limit of the free plan.
- **CPU time:** the free plan allows 10 ms of CPU per request. Most pages are served from the cache, but if the logs show *Exceeded CPU time limit* (error 1102), move to Workers Paid ($5/month).

## Local check of the Cloudflare build

From `web/`:

```bash
npm run cf:preview
```

This builds for Workers and serves the build locally on port 8787. Put local secrets in `web/.dev.vars`, which is gitignored.
