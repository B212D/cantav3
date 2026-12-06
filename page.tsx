import type { Metadata } from "next";
import Editor from "@/components/editor";

export const metadata: Metadata = {
  title: "Éditeur — QSL Facile",
  description: "Personnalisez votre design dans le studio QSL Facile.",
};

export default async function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Editor projectId={id} />;
}
