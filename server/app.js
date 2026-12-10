import { Hono } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { bodyLimit } from 'hono/body-limit';
import { servicePage } from './service-template.js';
import { load } from 'cheerio/slim';
import { fileTypeFromBuffer } from 'file-type';
import { eq, and, gt, lt, desc, sql } from 'drizzle-orm';
import { z } from 'zod';
import { pages, users, sessions, media, enquiries, rateLimits } from './schema.js';
import { checkPassword, tokenHash, newToken, hashPassword } from './auth.js';
import { cleanPage, enquirySchema } from './validation.js';

// Runtime-neutral (Cloudflare Workers + Node) API. `db` is a Drizzle PostgreSQL database.
const SECURITY_HEADERS = {
 'Content-Security-Policy': "default-src 'self';base-uri 'self';font-src 'self' https: data:;form-action 'self';frame-ancestors 'self';img-src 'self' data:;object-src 'none';script-src 'self';script-src-attr 'none';style-src 'self' https: 'unsafe-inline';upgrade-insecure-requests",
 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Resource-Policy': 'cross-origin', 'Origin-Agent-Cluster': '?1',
 'Referrer-Policy': 'no-referrer', 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains', 'X-Content-Type-Options': 'nosniff',
 'X-DNS-Prefetch-Control': 'off', 'X-Download-Options': 'noopen', 'X-Frame-Options': 'SAMEORIGIN', 'X-Permitted-Cross-Domain-Policies': 'none', 'X-XSS-Protection': '0',
};
const MAX_IMAGE = 8 * 1024 * 1024;
class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const tooLarge = message => () => { throw new HttpError(413, message); };
async function json(c) { try { return await c.req.json(); } catch { throw new HttpError(400, 'Invalid request body.'); } }
// The Cloudflare Pages proxy forwards the visitor IP in x-forwarded-for.
const clientIp = c => (c.req.header('x-forwarded-for') || '').split(',')[0].trim() || c.req.header('cf-connecting-ip') || 'unknown';

export function createApp(db, { origins = ['http://localhost:5173', 'http://127.0.0.1:5173'], production = false } = {}) {
 const app = new Hono();
 const cookie = { httpOnly: true, secure: production, sameSite: 'Lax', path: '/api', maxAge: 12 * 60 * 60 };
 const clearSession = c => deleteCookie(c, 'cameo_session', { httpOnly: true, secure: production, sameSite: 'Lax', path: '/api' });

 // Fixed-window limiter stored in PostgreSQL so every Worker isolate shares the count.
 const rateLimit = (name, limit, windowMs) => async (c, next) => {
  const key = `${name}:${tokenHash(clientIp(c))}`;
  const [row] = await db.insert(rateLimits).values({ key, hits: 1, resetAt: new Date(Date.now() + windowMs) })
   .onConflictDoUpdate({ target: rateLimits.key, set: {
    hits: sql`CASE WHEN ${rateLimits.resetAt} <= now() THEN 1 ELSE ${rateLimits.hits} + 1 END`,
    resetAt: sql`CASE WHEN ${rateLimits.resetAt} <= now() THEN excluded.reset_at ELSE ${rateLimits.resetAt} END`,
   } }).returning();
  if (Math.random() < 0.02) await db.delete(rateLimits).where(lt(rateLimits.resetAt, new Date()));
  const reset = Math.max(0, Math.ceil((new Date(row.resetAt).getTime() - Date.now()) / 1000));
  c.header('RateLimit-Policy', `${limit};w=${windowMs / 1000}`);
  c.header('RateLimit', `limit=${limit}, remaining=${Math.max(0, limit - row.hits)}, reset=${reset}`);
  if (row.hits > limit) { c.header('Retry-After', String(reset)); return c.json({ error: 'Too many requests. Please try again later.' }, 429); }
  await next();
 };
 const auth = async (c, next) => {
  const token = getCookie(c, 'cameo_session');
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return c.json({ error: 'Please sign in.' }, 401);
  const [row] = await db.select({ id: users.id, email: users.email }).from(sessions).innerJoin(users, eq(sessions.userId, users.id)).where(and(eq(sessions.hash, tokenHash(token)), gt(sessions.expiresAt, new Date())));
  if (!row) return c.json({ error: 'Your session expired. Please sign in.' }, 401);
  c.set('user', row); c.set('sessionHash', tokenHash(token)); await next();
 };

 app.use('/api/*', async (c, next) => {
  // Same-origin Cloudflare proxy + Vite proxy: no cross-site cookies or wildcard CORS.
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method) && !origins.includes(c.req.header('origin'))) {
   c.res = c.json({ error: 'Untrusted request origin.' }, 403);
  } else await next();
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) c.res.headers.set(k, v);
  if (!c.res.headers.has('Cache-Control')) c.res.headers.set('Cache-Control', 'no-store');
 });
 app.use('/api/*', async (c, next) => c.req.path === '/api/admin/media' ? next() : bodyLimit({ maxSize: 3 * 1024 * 1024, onError: tooLarge('Page content is too large.') })(c, next));

 app.get('/api/health', async c => { await db.execute(sql`select 1`); return c.json({ ok: true }); });
 app.post('/api/auth/login', rateLimit('login', 15, 15 * 60 * 1000), async c => {
  const { email, password } = z.object({ email: z.email(), password: z.string().min(1).max(200) }).parse(await json(c));
  const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase().trim()));
  // Run a password derivation even for unknown accounts.
  const valid = user ? await checkPassword(password, user.password) : (await hashPassword(password), false);
  if (!valid) return c.json({ error: 'Email or password is incorrect.' }, 401);
  const token = newToken(); await db.insert(sessions).values({ hash: tokenHash(token), userId: user.id, expiresAt: new Date(Date.now() + cookie.maxAge * 1000) });
  setCookie(c, 'cameo_session', token, cookie); return c.json({ email: user.email });
 });
 app.get('/api/auth/me', auth, c => c.json(c.get('user')));
 app.post('/api/auth/logout', auth, async c => { await db.delete(sessions).where(eq(sessions.hash, c.get('sessionHash'))); clearSession(c); return c.json({ ok: true }); });
 app.post('/api/auth/password', auth, async c => {
  const { current, password } = z.object({ current: z.string().max(200), password: z.string().min(14).max(200) }).parse(await json(c));
  const [user] = await db.select().from(users).where(eq(users.id, c.get('user').id));
  if (!await checkPassword(current, user.password)) return c.json({ error: 'Current password is incorrect.' }, 400);
  const hashed = await hashPassword(password);
  await db.transaction(async tx => { await tx.update(users).set({ password: hashed }).where(eq(users.id, user.id)); await tx.delete(sessions).where(eq(sessions.userId, user.id)); });
  clearSession(c); return c.json({ ok: true });
 });
 app.get('/api/seo/pages', async c => c.json(await db.select({ slug: pages.slug, seo: sql`${pages.published}->'seo'`, updatedAt: pages.updatedAt }).from(pages).where(sql`${pages.published} IS NOT NULL`)));
 app.post('/api/admin/service-pages', auth, async c => {
  const data = z.object({ slug: z.string().regex(/^service-[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100), title: z.string().trim().min(1).max(150), summary: z.string().trim().min(1).max(500), image: z.string().max(2000).refine(v => /^\/(?!\/)/.test(v) || /^https:\/\//.test(v)) }).parse(await json(c));
  const [template] = await db.select().from(pages).where(eq(pages.slug, 'service-outdoor-signage'));
  if (!template) return c.json({ error: 'The service detail template is missing.' }, 409);
  const [row] = await db.insert(pages).values({ slug: data.slug, draft: servicePage(template.draft, data) }).onConflictDoNothing().returning();
  if (!row) return c.json({ error: 'That service URL already exists. Choose the existing page or use a new URL.' }, 409);
  return c.json(row, 201);
 });
 app.get('/api/pages/:slug', async c => {
  const [row] = await db.select({ content: pages.published }).from(pages).where(eq(pages.slug, c.req.param('slug')));
  if (!row?.content) return c.json({ error: 'Page not found.' }, 404);
  const content = structuredClone(row.content);
  content.sections = content.sections.map(s => { const $ = load(s.html, null, false); $('[data-service-hidden="true"]').remove(); return { ...s, html: $.html() }; });
  return c.json(content);
 });
 app.get('/api/admin/pages', auth, async c => c.json(await db.select({ slug: pages.slug, title: sql`${pages.draft}->>'title'`, version: pages.version, publishedVersion: pages.publishedVersion, updatedAt: pages.updatedAt }).from(pages).orderBy(pages.slug)));
 app.get('/api/admin/pages/:slug', auth, async c => { const [row] = await db.select().from(pages).where(eq(pages.slug, c.req.param('slug'))); return row ? c.json(row) : c.json({ error: 'Page not found.' }, 404); });
 app.put('/api/admin/pages/:slug', auth, async c => {
  const body = await json(c), slug = c.req.param('slug');
  const version = z.number().int().positive().parse(body?.version); const content = cleanPage(body?.content);
  if (content.slug !== slug) return c.json({ error: 'Page slug cannot be changed.' }, 400);
  const [row] = await db.update(pages).set({ draft: content, version: sql`${pages.version}+1`, updatedAt: new Date() }).where(and(eq(pages.slug, slug), eq(pages.version, version))).returning();
  return row ? c.json(row) : c.json({ error: 'This page changed in another session. Reload it before saving.' }, 409);
 });
 app.post('/api/admin/pages/:slug/publish', auth, async c => {
  const slug = c.req.param('slug'), version = z.number().int().positive().parse((await json(c))?.version);
  const [candidate] = await db.select().from(pages).where(and(eq(pages.slug, slug), eq(pages.version, version)));
  if (!candidate) return c.json({ error: 'The draft changed. Reload before publishing.' }, 409);
  let invalidServiceLink = false; const targets = new Set();
  for (const section of candidate.draft.sections.filter(s => s.visible)) {
   const $ = load(section.html);
   $('.signature-item').each((_, el) => { if ($(el).closest('[data-service-hidden="true"]').length) return; const href = $(el).find('.signature-btn a').attr('href'); if (/^\/service-[a-z0-9-]+$/.test(href || '')) targets.add(href.slice(1)); else invalidServiceLink = true; });
  }
  if (invalidServiceLink) return c.json({ error: 'Choose or create a detail page for every visible service card before publishing.' }, 422);
  for (const target of targets) { const [linked] = await db.select({ published: pages.published }).from(pages).where(eq(pages.slug, target)); if (!linked?.published) return c.json({ error: `Publish the ${target} detail page before publishing this service grid.` }, 422); }
  const [row] = await db.update(pages).set({ published: sql`${pages.draft}`, publishedVersion: pages.version, updatedAt: new Date() }).where(and(eq(pages.slug, slug), eq(pages.version, version))).returning();
  return row ? c.json(row) : c.json({ error: 'The draft changed. Reload before publishing.' }, 409);
 });
 app.post('/api/admin/pages', auth, async c => {
  const { source, slug, title } = z.object({ source: z.string(), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100).refine(s => !['admin', 'preview', 'api', 'assets', 'index', 'index-skin2'].includes(s)), title: z.string().min(1).max(200) }).parse(await json(c));
  const [old] = await db.select().from(pages).where(eq(pages.slug, source)); if (!old) return c.json({ error: 'Source page not found.' }, 404);
  const [row] = await db.insert(pages).values({ slug, draft: { ...old.draft, slug, title } }).onConflictDoNothing().returning();
  return row ? c.json(row, 201) : c.json({ error: 'That page URL already exists.' }, 409);
 });
 app.post('/api/admin/media', auth, bodyLimit({ maxSize: MAX_IMAGE + 64 * 1024, onError: tooLarge('Images must be 8 MB or smaller.') }), async c => {
  let file; try { file = (await c.req.formData()).get('file'); } catch { throw new HttpError(400, 'Invalid request body.'); }
  if (!file || typeof file === 'string') return c.json({ error: 'Choose an image.' }, 400);
  if (file.size > MAX_IMAGE) throw new HttpError(413, 'Images must be 8 MB or smaller.');
  const bytes = new Uint8Array(await file.arrayBuffer()), type = await fileTypeFromBuffer(bytes);
  if (!type || !['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif'].includes(type.mime)) return c.json({ error: 'Use a PNG, JPEG, WebP, GIF or AVIF image.' }, 400);
  const [row] = await db.insert(media).values({ name: (file.name || 'image').slice(0, 150), mime: type.mime, data: Buffer.from(bytes) }).returning({ id: media.id, name: media.name });
  return c.json({ ...row, url: `/api/media/${row.id}` }, 201);
 });
 app.get('/api/admin/media', auth, async c => c.json(await db.select({ id: media.id, name: media.name, mime: media.mime }).from(media).orderBy(desc(media.createdAt)).limit(200)));
 app.get('/api/media/:id', async c => {
  const id = z.uuid().parse(c.req.param('id')); const [row] = await db.select().from(media).where(eq(media.id, id));
  if (!row) return c.body(null, 404);
  return c.body(new Uint8Array(row.data), 200, { 'Content-Type': row.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Disposition': 'inline' });
 });
 app.post('/api/enquiries', rateLimit('enquiry', 8, 15 * 60 * 1000), async c => {
  const data = enquirySchema.parse(await json(c)); delete data.website;
  await db.insert(enquiries).values(data); return c.json({ message: 'Thank you. Your enquiry has been received.' }, 201);
 });
 app.get('/api/admin/enquiries', auth, async c => c.json(await db.select().from(enquiries).orderBy(desc(enquiries.createdAt)).limit(200)));
 app.patch('/api/admin/enquiries/:id', auth, async c => {
  const id = z.uuid().parse(c.req.param('id')); const status = z.enum(['new', 'read', 'closed']).parse((await json(c))?.status);
  await db.update(enquiries).set({ status }).where(eq(enquiries.id, id)); return c.json({ ok: true });
 });
 app.notFound(c => c.json({ error: 'Not found.' }, 404));
 app.onError((err, c) => {
  if (err instanceof z.ZodError) return c.json({ error: err.issues.map(i => i.message).join('; ') }, 400);
  if (err instanceof HttpError) return c.json({ error: err.message }, err.status);
  console.error('API error:', err.code || err.name, err.message);
  return c.json({ error: 'The request could not be completed. Please try again.' }, 500);
 });
 return app;
}
