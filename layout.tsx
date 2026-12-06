import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/dm-sans";
import "./globals.css";
import "./editor.css";

export const metadata: Metadata = {
  title: "QSL Facile — Votre studio de création",
  description: "Créez des cartes QSL, publications, affiches et visuels dans un studio de création simple et accessible. Créé par 14SD006 Bruno.",
  applicationName: "QSL Facile",
  keywords: ["QSL Facile", "carte QSL", "éditeur graphique", "14SD006", "radio", "design"],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
