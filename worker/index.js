// Cloudflare Worker entry for the Cameo CMS API.
// The Pages site reaches it through a service binding (env.API), so cookies stay same-origin.
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { createApp } from '../server/app.js';

export default {
 async fetch(request, env, ctx) {
  // Hyperdrive (optional binding) pools connections near the database; otherwise connect directly.
  const connectionString = env.HYPERDRIVE?.connectionString || env.DATABASE_URL;
  if (!connectionString) return Response.json({ error: 'The API database is not configured.' }, { status: 503 });
  if (!env.FRONTEND_ORIGIN) return Response.json({ error: 'FRONTEND_ORIGIN is not configured.' }, { status: 503 });
  // Workers cannot share sockets between requests: one client per request, closed afterwards.
  const client = new pg.Client({ connectionString, connectionTimeoutMillis: 15000 });
  try {
   await client.connect();
   const app = createApp(drizzle(client), { production: true, origins: env.FRONTEND_ORIGIN.split(',').map(s => s.trim()) });
   return await app.fetch(request, env, ctx);
  } catch (err) {
   console.error('API database error:', err.code || err.name, err.message);
   return Response.json({ error: 'The API is temporarily unavailable.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  } finally {
   ctx.waitUntil(client.end().catch(() => {}));
  }
 },
};
