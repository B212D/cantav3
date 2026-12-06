import type { DesignDocument } from "@/lib/designs";

export function isValidDocument(value: unknown): value is DesignDocument {
  if (!value || typeof value !== "object") return false;
  const doc = value as Partial<DesignDocument>;
  return typeof doc.width === "number" && doc.width >= 100 && doc.width <= 4000
    && typeof doc.height === "number" && doc.height >= 100 && doc.height <= 4000
    && !!doc.background && typeof doc.background.color === "string"
    && Array.isArray(doc.elements) && doc.elements.length <= 500;
}

export function isValidWorkspaceId(value: unknown): value is string {
  return typeof value === "string" && value.length >= 8 && value.length <= 120;
}
