import { index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { DesignDocument } from "@/lib/designs";

export const projects = pgTable("projects", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: text("workspace_id").notNull(),
  title: text("title").notNull(),
  category: text("category").notNull().default("QSL"),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  document: jsonb("document").$type<DesignDocument>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("projects_workspace_updated_idx").on(table.workspaceId, table.updatedAt)]);
