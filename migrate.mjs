#!/usr/bin/env node
/**
 * QSL Facile — idempotent database migration (safe to run many times).
 *
 * Creates the `projects` table and its index when they do not exist yet.
 * It runs automatically on Vercel before `next build` (see vercel.json)
 * and can also be launched by hand:  node scripts/migrate.mjs
 *
 * Keep this SQL in sync with src/db/schema.ts.
 */
import { config } from "dotenv";
import pg from "pg";

config({ path: [".env.local", ".env"], quiet: true });

// Prefer Neon's direct (unpooled) connection for schema changes.
const connectionString =
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL;

const onVercel = Boolean(process.env.VERCEL);

if (!connectionString) {
  console.warn(
    "\n⚠️  [QSL Facile] DATABASE_URL est absente : migration ignorée.\n" +
      "   Connectez une base Neon (Vercel → Storage → Neon) ou ajoutez DATABASE_URL,\n" +
      "   puis redéployez pour créer automatiquement la table des projets.\n",
  );
  process.exit(0);
}

let host = "";
try {
  host = new URL(connectionString).hostname;
} catch {
  host = "";
}

if (onVercel && ["localhost", "127.0.0.1", "::1", "[::1]"].includes(host)) {
  console.error(
    `\n❌ [QSL Facile] DATABASE_URL pointe vers une base locale (${host}).\n` +
      "   Sur Vercel, utilisez la chaîne de connexion fournie par Neon.\n",
  );
  process.exit(1);
}

const statements = [
  `CREATE TABLE IF NOT EXISTS "projects" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "workspace_id" text NOT NULL,
    "title" text NOT NULL,
    "category" text DEFAULT 'QSL' NOT NULL,
    "width" integer NOT NULL,
    "height" integer NOT NULL,
    "document" jsonb NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "projects_workspace_updated_idx" ON "projects" USING btree ("workspace_id", "updated_at")`,
];

const client = new pg.Client({ connectionString, connectionTimeoutMillis: 20_000 });
client.on("error", (error) => console.error("[QSL Facile] Connexion interrompue :", error.message));

try {
  await client.connect();
  await client.query("BEGIN");
  // Serialises concurrent builds (preview + production) that target the same database.
  await client.query("SELECT pg_advisory_xact_lock(hashtext('qsl-facile-migrations'))");
  for (const statement of statements) await client.query(statement);
  await client.query("COMMIT");
  const { rows } = await client.query('SELECT count(*)::int AS total FROM "projects"');
  console.log(
    `✅ [QSL Facile] Base de données prête : table "projects" OK (${rows[0].total} projet(s))` +
      (host ? ` sur ${host}.` : "."),
  );
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  console.error("\n❌ [QSL Facile] Migration impossible :", error instanceof Error ? error.message : error);
  console.error("   Vérifiez DATABASE_URL (chaîne de connexion Neon), puis relancez le déploiement.\n");
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
