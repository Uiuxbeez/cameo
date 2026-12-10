# Cameo React website and page builder

The React app preserves the current Cameo HTML/CSS design. The existing root HTML files remain as source references. The live React site reads **published content from PostgreSQL**, not those HTML files. The CMS edits section content while keeping its original markup and classes.

## Run locally

```powershell
npm ci
npm run dev
```

- Website: http://127.0.0.1:5173/
- Builder: http://127.0.0.1:5173/admin/page-builder
- Administrator: `admin@cameoadv.com`
- Initial password: the `ADMIN_PASSWORD` value in the ignored local `.env`. Use Account in the builder to change it. Changing it in the database does not rewrite `.env`.

The supplied database has already been migrated and seeded. The credential is only in the ignored server `.env`; it is not bundled into React. Keep `.env` out of Git and out of Cloudflare frontend build variables.

## Builder

- All 13 pages: Home, About, Services, six service detail pages, Projects, Jotun project detail, Clients, Contact.
- Select a page, then a section. Content edits text, images, image descriptions, links, and per-link new-tab behavior. Search finds a field by its content.
- Items duplicates or removes repeating cards/logos/list entries. Settings renames, hides, duplicates, or removes a section. Drag sections or use arrow controls to reorder.
- Add content sections or create a new draft page from an existing page layout. New pages need a navigation link added after publishing.
- Header and footer are editable for each page. They are **not synchronized across pages**.
- Preview shows the current unsaved draft, including mobile mode. Preview links and enquiry submission do not navigate/send.
- Save Draft persists without changing the live page. Publish saves first and then makes that version public. Concurrent edits are rejected with a reload message instead of silently overwriting someone else's work.
- Uploads support PNG, JPEG, WebP, GIF, and AVIF up to 8 MB. Uploaded image bytes are stored in PostgreSQL. This is suitable for a small CMS; use object storage for a large media library/video uploads. Existing videos remain in the static assets.
- Enquiries are saved in PostgreSQL and shown in the admin inbox. They do not send email notifications. Existing telephone, email, and WhatsApp links still work.

## API on Cloudflare Workers

The API (`server/app.js`, built on [Hono](https://hono.dev)) runs as the Worker **`cameo-api`** (`worker/index.js`, `worker/wrangler.jsonc`). The Pages site reaches it through a **service binding**, so the API has no public URL, login cookies stay same-origin, and there is no extra network hop. Locally, `npm run dev` still runs the same app on Node.

### First deployment

Run from the repository root, in this order:

```powershell
npx wrangler login
npm run db:migrate                                              # adds cameo_cms.rate_limits (additive, safe on the live DB)
npx wrangler secret put DATABASE_URL -c worker/wrangler.jsonc   # paste the Neon connection string
npm run deploy:api
```

`FRONTEND_ORIGIN` is set in `worker/wrangler.jsonc` (`https://cameo-edc.pages.dev`). Change it to your custom domain when you connect one; comma-separate several origins. Writes from any other Origin are rejected.

Then, in **Cloudflare Pages → cameo project → Settings → Bindings**, add a **Service binding** named `API` pointing to the Worker `cameo-api` (for Production, and for Preview if you use it). Redeploy Pages. You can then delete the `API_ORIGIN` Pages variable and the Railway service.

Until the binding exists, Pages keeps using `API_ORIGIN`, so Railway keeps serving during the switch-over.

### Plan and performance

- **Workers Paid plan ($5/month) is required.** Each login verifies an scrypt password hash, which takes about 40–50 ms of CPU. The Free plan allows 10 ms per request, so logins would fail there. Saving large pages (HTML sanitization) also needs more than 10 ms.
- **Hyperdrive is strongly recommended.** Without it, every request opens a new TLS connection to Neon (us-east-2). Setup is in the comments at the end of `worker/wrangler.jsonc`.
- Login and enquiry rate limits are stored in PostgreSQL (`cameo_cms.rate_limits`), so every Worker instance shares the same counts.

### Local Worker testing

Copy `worker/.dev.vars.example` to `worker/.dev.vars` (git-ignored), then run `npm run dev:worker`. This runs the real Workers runtime on your machine. Logs for the deployed API: `npx wrangler tail cameo-api`, or Workers → cameo-api → Logs in the dashboard.

### New empty database

The live database is already initialized; **do not reset it**. For a new empty database, run once from a trusted terminal with its environment set:

```powershell
npm run db:migrate
npm run db:seed
npm run admin:create
```

`admin:create` needs `ADMIN_EMAIL` and `ADMIN_PASSWORD` (14+ characters). It does not overwrite an existing user. `db:seed` inserts missing pages and preserves existing edits. Migrations use the direct endpoint derived from the pooled URL, or `DIRECT_DATABASE_URL` if set. Tables are isolated in `cameo_cms`; migration tracking is in `cameo_cms_migrations`.

For later schema changes, edit `server/schema.js`, run `npm run db:generate`, review the SQL, test against a development database/Neon branch, then run `npm run db:migrate` **before** `npm run deploy:api`.

## Cloudflare Pages frontend

Use a **Git-connected Pages project** so Cloudflare builds both the frontend and the root `functions/`:

| Setting | Value |
| --- | --- |
| Root directory | Repository root |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node version | 22 or newer |
| Service binding `API` | Worker `cameo-api` (preferred) |
| Variable `API_ORIGIN` | Only if not using the binding: an HTTPS URL of a public API (no `/api` suffix) |

`functions/api/[[path]].js` forwards `/api/*` to the Worker and `functions/_middleware.js` renders page content and SEO tags from it (`shared/api-client.js`). Do not upload only `dist` through the dashboard: that omits `functions/`. For CLI deployments, use `wrangler pages deploy dist` from the repository root.

After deploying, check `/api/health`, sign in, save and publish a draft, upload an image, and submit a contact enquiry.

## Source and verification

- `web/src/Page.jsx`: React section renderer.
- `web/src/admin/`: builder interface; `fields.js`: content bindings and repeating items.
- `web/src/runtime.js`: React lifecycle integration for navigation, theme, carousels, filtering, map and forms.
- `server/`: authenticated Hono API (runs on Workers and Node), Drizzle schema, migrations, sanitization and seeding.
- `worker/`: Cloudflare Worker entry and Wrangler config for the API.
- `content/pages.json`: reproducible initial import; not shipped as a public draft fallback.
- `assets/scss/`: original editable Sass. Additional React responsive fixes are in `web/src/public-overrides.css`.

```powershell
npm test
npm run build
node --env-file=.env scripts/verify-browser.mjs
```

The browser verification requires installed Chrome and the current administrator password in the environment. It temporarily edits the contact page title, checks draft isolation and publish, then restores the original. Do not run it while another editor is working on that page.

`npm run import:html` regenerates the initial seed from root HTML. It does not overwrite database content; `db:seed` is intentionally idempotent. Cloudflare Pages now serves published page content and metadata in the initial HTML through `functions/_middleware.js`, then React takes over the interactive interface. Local Vite development still uses client rendering.

Reference: [Workers + PostgreSQL](https://developers.cloudflare.com/workers/databases/connecting-to-databases/), [Hyperdrive](https://developers.cloudflare.com/hyperdrive/), [Pages service bindings](https://developers.cloudflare.com/pages/functions/bindings/#service-bindings), [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/), [Neon Drizzle guide](https://neon.com/docs/guides/drizzle).


## Service cards and detail pages

Service grids on Home and Services now have expandable item editors. Each item has a title, short information, image upload/library, image description, visibility toggle, move controls, and delete. Section introduction fields remain editable above the cards. Grids are page-specific; editing Home does not silently overwrite Services.

Create detail page generates an unpublished service page with a banner, overview, offerings, benefits and enquiry section using the existing service design. The card is linked to the draft. Save the grid draft, open the detail page, fill in its content and SEO, and publish it. Then publish the grid. The API blocks publishing visible service-card links to missing/unpublished service pages. Hiding/deleting a card affects that grid only and does not delete its detail page or remove it from search results; use the detail page's noindex option when appropriate.

## SEO deployment update

Deploy API changes (`npm run deploy:api`) **before** the frontend changes on Cloudflare Pages. Existing JSON page records are backward-compatible; no database migration or reseeding is needed.

Add a Cloudflare Pages production variable:

```text
SITE_URL=https://cameo-edc.pages.dev
```

Use your final canonical custom domain here once connected. Configure the equivalent `SITE_URL` for preview deployments to make alternate preview hosts noindex. Cloudflare's middleware returns HTML for all visitors, not only crawlers.

Page settings now include SEO title, description, canonical override, index/follow controls, Open Graph and Twitter card fields, social-image upload and alt text, generated Service/WebPage and breadcrumb JSON-LD, plus validated additional JSON-LD. Custom schema must describe actual visible content. Invalid JSON is rejected by the API. Title lengths and heading/alt checks are guidance, not ranking scores.

- `/sitemap.xml` contains published indexable pages, excluding alternate canonical URLs.
- `/robots.txt` provides crawl rules and the sitemap URL.
- Admin and preview responses are noindex.
- Missing pages return an HTTP 404; API outages return a retryable 503 rather than an empty indexable page.
- Legacy `.html` and trailing-slash page URLs redirect to their clean paths.
- Canonicals exclude tracking query strings. Metadata and page content are in the initial HTML for social bots and crawlers.

After deployment, check View Source, the sitemap, and a social-link preview. Submit `/sitemap.xml` in Google Search Console and validate applicable structured data with Google's Rich Results Test. Indexing, rich-result eligibility and rankings depend on content and search-engine decisions; metadata does not guarantee them.
