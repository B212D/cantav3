import { DatabaseConfigError } from "@/db";

export const MAX_REQUEST_CHARS = 4_200_000;

function errorCode(error: unknown): string {
  // Drizzle wraps driver errors in DrizzleQueryError and keeps the original as `cause`.
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth++) {
    const code = (current as { code?: unknown }).code;
    if (typeof code === "string") return code;
    current = (current as { cause?: unknown }).cause;
  }
  return "";
}

export function describeDatabaseError(error: unknown, fallback: string): { status: number; message: string } {
  if (error instanceof DatabaseConfigError) {
    return {
      status: 503,
      message: "La base de données n’est pas configurée. Ajoutez DATABASE_URL (Neon) dans les variables d’environnement Vercel, puis redéployez.",
    };
  }
  const code = errorCode(error);
  if (code === "42P01") {
    return {
      status: 503,
      message: "La table des projets n’existe pas encore. Redéployez sur Vercel ou lancez « node scripts/migrate.mjs ».",
    };
  }
  if (["ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "28P01", "3D000"].includes(code)) {
    return {
      status: 503,
      message: "Connexion à la base de données impossible. Vérifiez la valeur de DATABASE_URL.",
    };
  }
  return { status: 500, message: fallback };
}

export function databaseErrorResponse(error: unknown, fallback: string, logLabel: string) {
  console.error(logLabel, error);
  const { status, message } = describeDatabaseError(error, fallback);
  return Response.json({ error: message }, { status });
}

/** Reads a JSON body while enforcing Vercel's 4.5 MB request limit consistently everywhere. */
export async function readJsonBody(request: Request): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; response: Response }> {
  const raw = await request.text();
  if (raw.length > MAX_REQUEST_CHARS) {
    return {
      ok: false,
      response: Response.json({ error: "Ce design est trop lourd pour être enregistré (4 Mo maximum). Retirez ou remplacez certaines images importées." }, { status: 413 }),
    };
  }
  try {
    const body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid body");
    return { ok: true, body: body as Record<string, unknown> };
  } catch {
    return { ok: false, response: Response.json({ error: "Requête invalide." }, { status: 400 }) };
  }
}
