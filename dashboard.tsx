"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight, ArrowUpRight, Check, ChevronRight, CircleHelp, Clock3, Copy,
  Camera, Clapperboard, CreditCard, FileImage, FolderOpen, Home, Image as ImageIcon,
  LayoutTemplate, Mail, MoreHorizontal, Pencil, Plus, Presentation, Radio,
  Ruler, Search, Smartphone, Sparkles, Trash2, X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { DesignPreview } from "@/components/design-canvas";
import { cloneDocument, createBlankDocument, formatPresets, templates } from "@/lib/designs";
import type { DesignTemplate, Project } from "@/lib/designs";
import { createProject, deleteProject, editorUrl, fetchProjects, getWorkspaceId, updateProject } from "@/lib/workspace";

type View = "home" | "templates" | "projects" | "qsl";

const formatIcons: Record<string, LucideIcon> = {
  radio: Radio, instagram: Camera, presentation: Presentation, poster: FileImage,
  logo: Sparkles, story: Smartphone, business: CreditCard, video: Clapperboard,
};
const categoryTabs = ["Pour vous", "Cartes QSL", "Réseaux sociaux", "Affiches", "Présentations", "Cartes"];
const featuredIds = ["qsl-horizon", "social-bloom", "qsl-cosmos", "poster-desert", "presentation-ideas"];

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand-lockup">
      <span className="brand-symbol"><Sparkles size={compact ? 18 : 20} strokeWidth={2.6} /></span>
      {!compact && <span className="brand-word">QSL <strong>Facile</strong><span className="brand-dot">.</span></span>}
    </span>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const [view, setView] = useState<View>("home");
  const [category, setCategory] = useState("Pour vous");
  const [search, setSearch] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [customWidth, setCustomWidth] = useState(900);
  const [customHeight, setCustomHeight] = useState(540);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [menuId, setMenuId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [renameTarget, setRenameTarget] = useState<Project | null>(null);
  const [renameValue, setRenameValue] = useState("");

  useEffect(() => {
    const id = getWorkspaceId();
    fetchProjects(id).then(setProjects).catch((err) => setToast(err instanceof Error ? err.message : "Impossible de charger les projets pour le moment.")).finally(() => { setWorkspaceId(id); setLoadingProjects(false); });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const shownTemplates = useMemo(() => {
    let list = view === "home"
      ? featuredIds.map((id) => templates.find((item) => item.id === id)!).filter(Boolean)
      : [...templates];
    if (view === "qsl") list = templates.filter((item) => item.category === "QSL");
    if (category !== "Pour vous" && view !== "qsl") {
      const selected = category === "Cartes QSL" ? "QSL" : category;
      list = list.filter((item) => item.category === selected);
    }
    if (search.trim()) {
      const term = search.toLocaleLowerCase("fr").trim();
      list = list.filter((item) => `${item.title} ${item.category} ${item.description}`.toLocaleLowerCase("fr").includes(term));
    }
    return list;
  }, [view, category, search]);

  function navigate(next: View) {
    setView(next);
    setCategory("Pour vous");
    setSearch("");
    setMenuId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function createBlank(width: number, height: number, label: string, categoryName: string) {
    if (creating) return;
    setCreating(true);
    setError("");
    try {
      const project = await createProject(workspaceId || getWorkspaceId(), `${label} sans titre`, categoryName, createBlankDocument(width, height));
      router.push(editorUrl(project));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de créer le design.");
      setCreating(false);
    }
  }

  async function startFromTemplate(template: DesignTemplate) {
    if (creating) return;
    setCreating(true);
    setError("");
    try {
      const project = await createProject(workspaceId || getWorkspaceId(), template.title, template.category, cloneDocument(template.document));
      router.push(editorUrl(project));
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Impossible d'ouvrir ce modèle.");
      setCreating(false);
    }
  }

  async function duplicate(project: Project) {
    setMenuId(null);
    try {
      const copy = await createProject(workspaceId, `${project.title} (copie)`, project.category, cloneDocument(project.document));
      setProjects((current) => [copy, ...current]);
      setToast("Le design a été dupliqué.");
    } catch {
      setToast("Impossible de dupliquer ce design.");
    }
  }

  async function remove() {
    if (!deleteTarget) return;
    try {
      await deleteProject(deleteTarget.id, workspaceId);
      setProjects((current) => current.filter((item) => item.id !== deleteTarget.id));
      setToast("Le design a été supprimé.");
      setDeleteTarget(null);
    } catch {
      setToast("Impossible de supprimer ce design.");
    }
  }

  async function rename() {
    if (!renameTarget || !renameValue.trim()) return;
    try {
      const updated = await updateProject(renameTarget.id, workspaceId, { title: renameValue.trim() });
      setProjects((current) => current.map((item) => item.id === updated.id ? updated : item));
      setRenameTarget(null);
      setToast("Nom du design modifié.");
    } catch {
      setToast("Impossible de renommer ce design.");
    }
  }

  function templateCard(template: DesignTemplate) {
    return (
      <button type="button" className="template-card" key={template.id} onClick={() => startFromTemplate(template)} aria-label={`Créer à partir du modèle ${template.title}`}>
        <div className="template-thumb">
          <div className="template-artboard" style={{ aspectRatio: `${template.document.width}/${template.document.height}` }}>
            <DesignPreview document={template.document} />
          </div>
          {template.badge && <span className="template-badge"><Sparkles size={11} /> {template.badge}</span>}
          <span className="template-hover-action"><Plus size={16} /> Utiliser ce modèle</span>
        </div>
        <div className="template-info">
          <span className="template-title">{template.title}</span>
          <span className="template-category">{template.category}</span>
        </div>
      </button>
    );
  }

  function projectCard(project: Project) {
    return (
      <div className="project-card" key={project.id}>
        <button type="button" className="project-open" onClick={() => router.push(editorUrl(project))} aria-label={`Ouvrir ${project.title}`}>
          <div className="project-thumb">
            <div className="template-artboard" style={{ aspectRatio: `${project.document.width}/${project.document.height}` }}>
              <DesignPreview document={project.document} />
            </div>
            <span className="project-edit-overlay"><Pencil size={16} /> Modifier le design</span>
          </div>
        </button>
        <div className="project-meta">
          <div className="project-text"><strong>{project.title}</strong><span>{project.category} · {new Date(project.updatedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span></div>
          <div className="project-menu-wrap">
            <button type="button" className="icon-button subtle project-more" aria-label={`Options pour ${project.title}`} onClick={() => setMenuId(menuId === project.id ? null : project.id)}><MoreHorizontal size={20} /></button>
            {menuId === project.id && <div className="project-menu">
              <button type="button" onClick={() => { setRenameTarget(project); setRenameValue(project.title); setMenuId(null); }}><Pencil size={15} /> Renommer</button>
              <button type="button" onClick={() => duplicate(project)}><Copy size={15} /> Dupliquer</button>
              <button type="button" className="danger" onClick={() => { setDeleteTarget(project); setMenuId(null); }}><Trash2 size={15} /> Supprimer</button>
            </div>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-app">
      <header className="dashboard-topbar">
        <button type="button" className="brand-button" onClick={() => navigate("home")} aria-label="QSL Facile, accueil"><Brand /></button>
        <span className="header-divider" />
        <nav className="top-nav" aria-label="Navigation principale">
          <button type="button" className={view === "home" ? "active" : ""} onClick={() => navigate("home")}>Accueil</button>
          <button type="button" className={view === "templates" ? "active" : ""} onClick={() => navigate("templates")}>Modèles</button>
          <button type="button" className={view === "projects" ? "active" : ""} onClick={() => navigate("projects")}>Mes projets</button>
          <button type="button" className={view === "qsl" ? "active" : ""} onClick={() => navigate("qsl")}>Cartes QSL</button>
        </nav>
        <div className="topbar-end">
          <span className="topbar-free"><Check size={14} /> Tout est inclus</span>
          <button type="button" className="topbar-create" onClick={() => setCreateOpen(true)}><Plus size={19} strokeWidth={2.7} /> Créer un design</button>
          <button type="button" className="avatar-button" onClick={() => { setToast("Studio de 14SD006 Bruno"); }} aria-label="Studio de Bruno">B</button>
        </div>
      </header>

      <aside className="dashboard-sidebar">
        <div className="sidebar-top">
          <p className="sidebar-eyebrow">ESPACE DE TRAVAIL</p>
          <button type="button" className="sidebar-create" onClick={() => setCreateOpen(true)}><Plus size={19} strokeWidth={2.7} /> Créer un design <ChevronRight size={17} /></button>
          <div className="sidebar-group">
            <button type="button" className={`sidebar-link ${view === "home" ? "selected" : ""}`} onClick={() => navigate("home")}><Home size={19} /> Accueil</button>
            <button type="button" className={`sidebar-link ${view === "projects" ? "selected" : ""}`} onClick={() => navigate("projects")}><FolderOpen size={19} /> Tous les projets</button>
            <button type="button" className={`sidebar-link ${view === "templates" ? "selected" : ""}`} onClick={() => navigate("templates")}><LayoutTemplate size={19} /> Modèles</button>
          </div>
          <p className="sidebar-eyebrow discover-label">DÉCOUVRIR</p>
          <div className="sidebar-group">
            <button type="button" className={`sidebar-link ${view === "qsl" ? "selected" : ""}`} onClick={() => navigate("qsl")}><Radio size={19} /> Cartes QSL <span className="sidebar-new">NEW</span></button>
            <button type="button" className="sidebar-link" onClick={() => { navigate("templates"); setCategory("Réseaux sociaux"); }}><Camera size={19} /> Réseaux sociaux</button>
            <button type="button" className="sidebar-link" onClick={() => { navigate("templates"); setCategory("Affiches"); }}><ImageIcon size={19} /> Affiches & visuels</button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-promo"><span className="promo-sparkle"><Sparkles size={18} /></span><strong>La créativité, en toute liberté.</strong><span>Tous vos outils de création réunis au même endroit.</span><button type="button" onClick={() => setCreateOpen(true)}>Commencer <ArrowRight size={14} /></button></div>
          <a href="mailto:bruno312design@gmail.com" className="sidebar-help"><CircleHelp size={18} /> Besoin d’aide ? <ArrowUpRight size={15} /></a>
          <div className="sidebar-author"><span className="author-avatar">B</span><span><strong>14SD006 Bruno</strong><small>Créateur de QSL Facile</small></span></div>
        </div>
      </aside>

      <main className="dashboard-main">
        {view === "home" && <>
          <div className="page-greeting"><div><span className="page-eyebrow"><span className="eyebrow-line" /> VOTRE STUDIO CRÉATIF</span><h2>Bonjour, créateur <span className="wave">✳</span></h2></div><span className="greeting-date">Laissez libre cours à vos idées.</span></div>
          <section className="dashboard-hero">
            <span className="hero-glow hero-glow-one" /><span className="hero-glow hero-glow-two" /><span className="hero-grid" />
            <div className="hero-content">
              <div className="hero-label"><Sparkles size={13} /> CRÉEZ SANS LIMITES</div>
              <h1>Qu’allez-vous créer<br /> aujourd’hui ?</h1>
              <p>De la première idée au design final, tout commence ici.</p>
              <div className="hero-search"><Search size={19} /><input aria-label="Rechercher un modèle" placeholder="Rechercher un modèle ou une inspiration..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") setView("templates"); }} /><button type="button" onClick={() => setView("templates")}>Rechercher <ArrowRight size={16} /></button></div>
            </div>
            <div className="hero-visual" aria-hidden="true"><div className="hero-mini-card hero-mini-back" style={{ backgroundImage: "url('/images/pink-flower.jpg')" }}><span>BLOOM<br />WITH JOY</span></div><div className="hero-mini-card hero-mini-main" style={{ backgroundImage: "url('/images/ocean-sunset.jpg')" }}><span className="hero-mini-top">QSL CARD · 2026</span><strong>14SD006</strong><span className="hero-mini-bottom">73 & GOOD DX ↗</span></div><div className="hero-art-star">✦</div><div className="hero-art-dot" /></div>
          </section>

          <section className="dashboard-section formats-section">
            <div className="section-head"><div><h2>Que voulez-vous créer ?</h2><p>Choisissez un format pour démarrer avec une page blanche.</p></div><button type="button" className="text-action" onClick={() => setCreateOpen(true)}>Tous les formats <ArrowRight size={16} /></button></div>
            <div className="format-grid">
              {formatPresets.map((format) => { const Icon = formatIcons[format.icon]; return <button type="button" key={format.id} className="format-card" onClick={() => createBlank(format.width, format.height, format.label, format.category)} disabled={creating}><span className="format-icon" style={{ backgroundColor: format.color }}><Icon size={25} strokeWidth={1.8} /></span><strong>{format.label}</strong><small>{format.subtitle}</small></button>; })}
            </div>
          </section>

          <section className="dashboard-section templates-section">
            <div className="section-head"><div><div className="section-kicker"><Sparkles size={14} /> FAIT POUR VOUS</div><h2>Un peu d’inspiration pour commencer</h2><p>Choisissez un modèle et faites-en quelque chose d’unique.</p></div><button type="button" className="text-action" onClick={() => navigate("templates")}>Explorer les modèles <ArrowRight size={16} /></button></div>
            <div className="template-grid">{shownTemplates.map(templateCard)}</div>
          </section>

          <section className="dashboard-section recent-section">
            <div className="section-head"><div><h2>Vos créations récentes</h2><p>Reprenez là où vous vous étiez arrêté.</p></div><button type="button" className="text-action" onClick={() => navigate("projects")}>Voir tous les projets <ArrowRight size={16} /></button></div>
            {loadingProjects ? <div className="projects-loading">Chargement de vos créations...</div> : projects.length ? <div className="project-grid">{projects.slice(0, 4).map(projectCard)}</div> : <div className="empty-projects"><span><FolderOpen size={26} /></span><div><strong>Votre prochain chef-d’œuvre commence ici.</strong><p>Vos designs apparaîtront dans cet espace une fois créés.</p></div><button type="button" onClick={() => setCreateOpen(true)}>Créer mon premier design <ArrowRight size={16} /></button></div>}
          </section>
        </>}

        {view === "templates" && <>
          <div className="inner-page-heading"><span className="page-eyebrow"><span className="eyebrow-line" /> LA BIBLIOTHÈQUE</span><h1>Des modèles pour chaque idée<span className="heading-period">.</span></h1><p>Un point de départ inspirant, un résultat entièrement à vous.</p></div>
          <div className="catalog-search"><Search size={19} /><input id="catalog-search" placeholder="Rechercher un modèle, un style, une idée..." aria-label="Rechercher dans les modèles" value={search} onChange={(e) => setSearch(e.target.value)} />{search && <button type="button" onClick={() => setSearch("")} aria-label="Effacer la recherche"><X size={17} /></button>}</div>
          <div className="category-tabs">{categoryTabs.map((tab) => <button type="button" key={tab} className={category === tab ? "active" : ""} onClick={() => setCategory(tab)}>{tab}</button>)}</div>
          <div className="results-head"><h2>{category === "Pour vous" ? "Tous les modèles" : category}</h2><span>{shownTemplates.length} modèle{shownTemplates.length > 1 ? "s" : ""}</span></div>
          {shownTemplates.length ? <div className="template-grid catalog-grid">{shownTemplates.map(templateCard)}</div> : <div className="no-results"><Search size={26} /><h3>Aucun modèle trouvé</h3><p>Essayez un autre mot-clé ou explorez toutes les catégories.</p><button type="button" onClick={() => { setSearch(""); setCategory("Pour vous"); }}>Voir tous les modèles</button></div>}
        </>}

        {view === "qsl" && <>
          <div className="qsl-banner"><div className="qsl-banner-copy"><span className="qsl-banner-label"><Radio size={15} /> L’UNIVERS RADIO</span><h1>Les ondes nous<br /> rapprochent<span>.</span></h1><p>Créez une carte QSL mémorable pour chaque contact. Personnalisez votre indicatif, vos couleurs et votre message.</p><button type="button" onClick={() => createBlank(900, 540, "Carte QSL", "QSL")} disabled={creating}><Plus size={18} /> Créer ma carte QSL</button></div><div className="qsl-banner-art"><div className="qsl-banner-preview"><DesignPreview document={templates[0].document} /></div><span className="qsl-signal signal-one" /><span className="qsl-signal signal-two" /></div></div>
          <section className="dashboard-section"><div className="section-head"><div><div className="section-kicker"><Sparkles size={14} /> CONÇUS POUR VOUS</div><h2>Modèles de cartes QSL</h2><p>Une belle façon de confirmer chaque liaison radio.</p></div></div><div className="template-grid qsl-grid">{shownTemplates.map(templateCard)}</div></section>
          <div className="qsl-note"><Radio size={22} /><div><strong>73 & Good DX !</strong><p>Chaque modèle est entièrement modifiable : indicatif, couleurs, images, textes et dimensions.</p></div></div>
        </>}

        {view === "projects" && <>
          <div className="inner-page-heading projects-heading"><span className="page-eyebrow"><span className="eyebrow-line" /> VOTRE ESPACE</span><h1>Toutes vos créations<span className="heading-period">.</span></h1><p>Vos idées, vos projets, votre univers. Retrouvez tout au même endroit.</p><button type="button" className="heading-create" onClick={() => setCreateOpen(true)}><Plus size={18} /> Nouveau design</button></div>
          <div className="results-head"><h2>Mes projets</h2><span>{projects.length} projet{projects.length > 1 ? "s" : ""}</span></div>
          {loadingProjects ? <div className="projects-loading">Chargement de vos créations...</div> : projects.length ? <div className="project-grid all-projects">{projects.map(projectCard)}</div> : <div className="projects-empty-large"><span className="empty-large-icon"><FolderOpen size={37} /></span><h2>À vous de créer !</h2><p>Vous n’avez pas encore de projet. Commencez avec un modèle ou une page blanche et donnez vie à vos idées.</p><button type="button" onClick={() => setCreateOpen(true)}><Plus size={18} /> Créer un design</button></div>}
        </>}

        <footer className="dashboard-footer"><span><Brand compact /> QSL Facile © {new Date().getFullYear()}</span><span>Créé avec passion par <strong>14SD006 Bruno</strong> <span className="footer-separator">·</span> <a href="mailto:bruno312design@gmail.com"><Mail size={14} /> bruno312design@gmail.com</a></span></footer>
      </main>

      {createOpen && <div className="modal-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) { setCreateOpen(false); setError(""); } }}><div className="create-modal" role="dialog" aria-modal="true" aria-labelledby="create-title"><div className="modal-header"><div><span className="modal-kicker"><Sparkles size={14} /> À VOUS DE JOUER</span><h2 id="create-title">Créer un design</h2><p>Choisissez votre format et laissez parler votre créativité.</p></div><button type="button" className="icon-button" onClick={() => { setCreateOpen(false); setError(""); }} aria-label="Fermer"><X size={21} /></button></div><div className="modal-format-grid">{formatPresets.map((format) => { const Icon = formatIcons[format.icon]; return <button type="button" key={format.id} onClick={() => createBlank(format.width, format.height, format.label, format.category)} disabled={creating}><span style={{ background: format.color }}><Icon size={22} /></span><strong>{format.label}</strong><small>{format.subtitle}</small><ChevronRight size={17} className="modal-format-arrow" /></button>; })}</div><div className="custom-format"><div><span className="custom-icon"><Ruler size={19} /></span><span><strong>Dimensions personnalisées</strong><small>Créez un format à votre image (100 à 4000 px).</small></span></div><div className="custom-controls"><label><span>Largeur</span><input type="number" min="100" max="4000" value={customWidth} onChange={(e) => setCustomWidth(Number(e.target.value))} /></label><span className="custom-x">×</span><label><span>Hauteur</span><input type="number" min="100" max="4000" value={customHeight} onChange={(e) => setCustomHeight(Number(e.target.value))} /></label><button type="button" disabled={creating || customWidth < 100 || customHeight < 100 || customWidth > 4000 || customHeight > 4000} onClick={() => createBlank(customWidth, customHeight, "Design personnalisé", "Personnalisé")} aria-label="Créer avec ces dimensions"><ArrowRight size={18} /></button></div></div>{error && <p className="modal-error">{error}</p>}{creating && <p className="modal-progress">Création de votre espace de travail...</p>}</div></div>}

      {deleteTarget && <div className="modal-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) setDeleteTarget(null); }}><div className="small-modal" role="dialog" aria-modal="true"><span className="small-modal-icon danger-icon"><Trash2 size={23} /></span><h2>Supprimer ce design ?</h2><p>« {deleteTarget.title} » sera définitivement supprimé. Cette action ne peut pas être annulée.</p><div className="small-modal-actions"><button type="button" onClick={() => setDeleteTarget(null)}>Annuler</button><button type="button" className="delete-confirm" onClick={remove}>Supprimer</button></div></div></div>}
      {renameTarget && <div className="modal-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) setRenameTarget(null); }}><div className="small-modal" role="dialog" aria-modal="true"><span className="small-modal-icon"><Pencil size={22} /></span><h2>Renommer le design</h2><p>Donnez un nom qui vous ressemble à votre création.</p><input className="rename-input" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") rename(); }} autoFocus maxLength={120} /><div className="small-modal-actions"><button type="button" onClick={() => setRenameTarget(null)}>Annuler</button><button type="button" className="primary-confirm" onClick={rename}>Enregistrer</button></div></div></div>}
      {creating && !createOpen && <div className="creating-overlay"><span className="loading-spinner" /> Préparation de votre design...</div>}
      {toast && <div className="toast-message"><Check size={17} /> {toast}<button type="button" onClick={() => setToast("")} aria-label="Fermer"><X size={14} /></button></div>}
    </div>
  );
}
