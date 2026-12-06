import type { DesignDocument, Project } from "@/lib/designs";
import { makeId } from "@/lib/designs";

const STORAGE_KEY = "qsl-facile-workspace";

export function getWorkspaceId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = window.localStorage.getItem(STORAGE_KEY);
    if (!id) {
      id = makeId();
      window.localStorage.setItem(STORAGE_KEY, id);
    }
    return id;
  } catch {
    // Local storage can be disabled; this tab can still create and edit designs.
    if (!window.name.startsWith("qsl-workspace:")) window.name = `qsl-workspace:${makeId()}`;
    return window.name.replace("qsl-workspace:", "");
  }
}

// Vercel rejects request bodies above 4.5 MB; keep a safety margin.
export const MAX_DESIGN_CHARS = 4_000_000;

export class DesignTooLargeError extends Error {
  constructor() {
    super("Ce design est trop lourd pour être enregistré (4 Mo maximum). Retirez ou remplacez certaines images importées.");
    this.name = "DesignTooLargeError";
  }
}

async function jsonRequest<T>(url: string, init?: RequestInit): Promise<T> {
  if (typeof init?.body === "string" && init.body.length > MAX_DESIGN_CHARS) throw new DesignTooLargeError();
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (response.status === 413) throw new DesignTooLargeError();
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Une erreur est survenue. Réessayez.");
  return result as T;
}

export async function fetchProjects(workspaceId: string): Promise<Project[]> {
  return jsonRequest<Project[]>(`/api/projects?workspaceId=${encodeURIComponent(workspaceId)}`);
}

export async function fetchProject(id: string, workspaceId: string): Promise<Project> {
  return jsonRequest<Project>(`/api/projects/${id}?workspaceId=${encodeURIComponent(workspaceId)}`);
}

export async function createProject(workspaceId: string, title: string, category: string, document: DesignDocument): Promise<Project> {
  return jsonRequest<Project>("/api/projects", {
    method: "POST",
    body: JSON.stringify({ workspaceId, title, category, document }),
  });
}

export async function updateProject(id: string, workspaceId: string, changes: { title?: string; document?: DesignDocument; category?: string }): Promise<Project> {
  return jsonRequest<Project>(`/api/projects/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ workspaceId, ...changes }),
  });
}

export async function deleteProject(id: string, workspaceId: string): Promise<void> {
  await jsonRequest<{ ok: boolean }>(`/api/projects/${id}?workspaceId=${encodeURIComponent(workspaceId)}`, { method: "DELETE" });
}

export function editorUrl(project: Pick<Project, "id" | "workspaceId">) {
  return `/editor/${project.id}?w=${encodeURIComponent(project.workspaceId)}`;
}
