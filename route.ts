import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { databaseErrorResponse, readJsonBody } from "@/db/errors";
import { projects } from "@/db/schema";
import { isValidDocument, isValidWorkspaceId } from "@/lib/document-validation";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };
const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export async function GET(request: Request, context: Context) {
  const { id } = await context.params;
  const workspaceId = new URL(request.url).searchParams.get("workspaceId");
  if (!isUuid(id) || !isValidWorkspaceId(workspaceId)) return Response.json({ error: "Projet introuvable." }, { status: 404 });
  try {
    const [project] = await getDb()
      .select()
      .from(projects)
      .where(and(eq(projects.id, id), eq(projects.workspaceId, workspaceId)))
      .limit(1);
    if (!project) return Response.json({ error: "Projet introuvable." }, { status: 404 });
    return Response.json(project);
  } catch (error) {
    return databaseErrorResponse(error, "Impossible de charger ce projet.", "Could not load project");
  }
}

export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params;
  if (!isUuid(id)) return Response.json({ error: "Projet introuvable." }, { status: 404 });
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const { body } = parsed;
  if (!isValidWorkspaceId(body.workspaceId)) return Response.json({ error: "Studio invalide." }, { status: 400 });
  if (body.document !== undefined && !isValidDocument(body.document)) {
    return Response.json({ error: "Document invalide." }, { status: 400 });
  }
  const document = isValidDocument(body.document) ? body.document : null;
  try {
    const [project] = await getDb().update(projects).set({
      ...(typeof body.title === "string" ? { title: body.title.trim().slice(0, 120) || "Design sans titre" } : {}),
      ...(typeof body.category === "string" ? { category: body.category.slice(0, 60) } : {}),
      ...(document ? { document, width: document.width, height: document.height } : {}),
      updatedAt: new Date(),
    }).where(and(eq(projects.id, id), eq(projects.workspaceId, body.workspaceId))).returning();
    if (!project) return Response.json({ error: "Projet introuvable." }, { status: 404 });
    return Response.json(project);
  } catch (error) {
    return databaseErrorResponse(error, "Impossible d’enregistrer ce projet.", "Could not save project");
  }
}

export async function DELETE(request: Request, context: Context) {
  const { id } = await context.params;
  const workspaceId = new URL(request.url).searchParams.get("workspaceId");
  if (!isUuid(id) || !isValidWorkspaceId(workspaceId)) return Response.json({ error: "Projet introuvable." }, { status: 404 });
  try {
    const [deleted] = await getDb()
      .delete(projects)
      .where(and(eq(projects.id, id), eq(projects.workspaceId, workspaceId)))
      .returning({ id: projects.id });
    if (!deleted) return Response.json({ error: "Projet introuvable." }, { status: 404 });
    return Response.json({ ok: true });
  } catch (error) {
    return databaseErrorResponse(error, "Impossible de supprimer ce projet.", "Could not delete project");
  }
}
