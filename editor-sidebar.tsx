"use client";

/* eslint-disable @next/next/no-img-element -- Uploaded data URLs need native image rendering. */

import { useRef, useState } from "react";
import {
  ArrowDown, ArrowUp, Circle, Eye, EyeOff, FolderOpen, Image as ImageIcon,
  Layers3, LayoutTemplate, Lock, Minus, Palette, Plus, Radio, Search,
  Sparkles, Square, Star, Triangle, Type, Unlock, Upload, X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { DesignPreview, elementLabel } from "@/components/design-canvas";
import { colorPalette, gradientPalette, photoLibrary, templates } from "@/lib/designs";
import type { DesignDocument, DesignElement, DesignTemplate, ElementType, Project } from "@/lib/designs";

export type EditorTab = "templates" | "qsl" | "elements" | "text" | "photos" | "uploads" | "background" | "layers" | "projects";

const tabs: { id: EditorTab; label: string; icon: LucideIcon }[] = [
  { id: "templates", label: "Modèles", icon: LayoutTemplate },
  { id: "qsl", label: "QSL radio", icon: Radio },
  { id: "elements", label: "Éléments", icon: Square },
  { id: "text", label: "Texte", icon: Type },
  { id: "photos", label: "Photos", icon: ImageIcon },
  { id: "uploads", label: "Importer", icon: Upload },
  { id: "background", label: "Fond", icon: Palette },
  { id: "layers", label: "Calques", icon: Layers3 },
  { id: "projects", label: "Projets", icon: FolderOpen },
];

const shapes: { type: ElementType; label: string; icon: LucideIcon }[] = [
  { type: "rectangle", label: "Rectangle", icon: Square },
  { type: "ellipse", label: "Cercle", icon: Circle },
  { type: "triangle", label: "Triangle", icon: Triangle },
  { type: "star", label: "Étoile", icon: Star },
  { type: "line", label: "Ligne", icon: Minus },
];

export type EditorSidebarProps = {
  document: DesignDocument;
  activeTab: EditorTab;
  open: boolean;
  selectedId: string | null;
  recentProjects: Project[];
  uploadedImages: string[];
  onTabClick: (tab: EditorTab) => void;
  onClose: () => void;
  onTemplate: (template: DesignTemplate) => void;
  onAddElement: (type: ElementType, overrides?: Partial<DesignElement>) => void;
  onAddPhoto: (src: string) => void;
  onReplaceCallsign: (callsign: string) => void;
  onUpload: (files: FileList | File[]) => void;
  onBackground: (background: DesignDocument["background"]) => void;
  onSelect: (id: string) => void;
  onPatch: (id: string, changes: Partial<DesignElement>) => void;
  onMoveLayer: (id: string, direction: 1 | -1) => void;
  onOpenProject: (project: Project) => void;
};

export default function EditorSidebar({ document, activeTab, open, selectedId, recentProjects, uploadedImages, onTabClick, onClose, onTemplate, onAddElement, onAddPhoto, onReplaceCallsign, onUpload, onBackground, onSelect, onPatch, onMoveLayer, onOpenProject }: EditorSidebarProps) {
  const [templateSearch, setTemplateSearch] = useState("");
  const [templateCategory, setTemplateCategory] = useState("Tous");
  const [photoSearch, setPhotoSearch] = useState("");
  const [callsign, setCallsign] = useState("14SD006");
  const [contactCall, setContactCall] = useState("");
  const [frequency, setFrequency] = useState("27.555 MHz");
  const [mode, setMode] = useState("USB");
  const [signal, setSignal] = useState("59");
  const [contactDate, setContactDate] = useState(() => new Date().toISOString().slice(0, 10));
  const uploadRef = useRef<HTMLInputElement>(null);
  const currentTab = tabs.find((item) => item.id === activeTab)!;
  const filteredTemplates = templates.filter((item) =>
    (templateCategory === "Tous" || item.category === templateCategory)
    && `${item.title} ${item.category}`.toLocaleLowerCase("fr").includes(templateSearch.toLocaleLowerCase("fr"))
  );
  const filteredPhotos = photoLibrary.filter((item) => `${item.title} ${item.category}`.toLocaleLowerCase("fr").includes(photoSearch.toLocaleLowerCase("fr")));

  return (
    <div className="editor-sidebar-wrap">
      <nav className="editor-tool-rail" aria-label="Outils de création">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button type="button" key={id} className={`tool-rail-button ${activeTab === id && open ? "active" : ""}`} onClick={() => onTabClick(id)} title={label} aria-label={label}>
            <Icon size={21} strokeWidth={1.9} /><span>{label}</span>
          </button>
        ))}
        <div className="rail-spacer" />
        <span className="rail-bottom-mark"><Radio size={19} /></span>
      </nav>

      {open && <aside className="editor-side-panel">
        <div className="panel-title-row"><div><span className="panel-kicker">OUTILS CRÉATIFS</span><h2>{currentTab.label}</h2></div><button type="button" className="panel-close" onClick={onClose} aria-label="Fermer le panneau"><X size={18} /></button></div>
        <div className="panel-scroll">
          {activeTab === "templates" && <>
            <div className="panel-search"><Search size={17} /><input placeholder="Rechercher un modèle..." aria-label="Rechercher un modèle" value={templateSearch} onChange={(e) => setTemplateSearch(e.target.value)} /></div>
            <div className="panel-chips">{["Tous", "QSL", "Réseaux sociaux", "Affiches", "Présentations", "Cartes"].map((item) => <button type="button" key={item} className={templateCategory === item ? "active" : ""} onClick={() => setTemplateCategory(item)}>{item}</button>)}</div>
            <div className="panel-section-title"><span>À explorer</span><small>{filteredTemplates.length} modèles</small></div>
            <div className="sidebar-template-grid">{filteredTemplates.map((template) => <button type="button" key={template.id} className="sidebar-template" onClick={() => onTemplate(template)} title={`Utiliser ${template.title}`}><div className="sidebar-template-image"><div className="sidebar-preview-fit" style={{ aspectRatio: `${template.document.width}/${template.document.height}` }}><DesignPreview document={template.document} /></div></div><strong>{template.title}</strong><span>{template.category}</span></button>)}</div>
            {!filteredTemplates.length && <p className="panel-empty-text">Aucun modèle trouvé pour cette recherche.</p>}
          </>}

          {activeTab === "qsl" && <>
            <div className="panel-tip"><Radio size={17} /><span>Personnalisez votre indicatif et créez une fiche de liaison en quelques clics.</span></div>
            <div className="panel-section-title"><span>Votre station</span></div>
            <div className="qsl-form"><label>Votre indicatif<input value={callsign} onChange={(e) => setCallsign(e.target.value.toUpperCase())} maxLength={24} placeholder="14SD006" /></label><button type="button" className="qsl-apply-button" disabled={!callsign.trim()} onClick={() => onReplaceCallsign(callsign.trim())}><Sparkles size={15} /> Appliquer au design</button></div>
            <div className="panel-section-title spaced"><span>Informations de liaison</span></div>
            <div className="qsl-form"><label>Indicatif du contact<input value={contactCall} onChange={(e) => setContactCall(e.target.value.toUpperCase())} maxLength={24} placeholder="Ex. 14AT123" /></label><div className="qsl-form-two"><label>Fréquence<input value={frequency} onChange={(e) => setFrequency(e.target.value)} placeholder="27.555 MHz" /></label><label>Mode<select value={mode} onChange={(e) => setMode(e.target.value)}><option>USB</option><option>LSB</option><option>AM</option><option>FM</option><option>SSB</option><option>Digital</option></select></label></div><div className="qsl-form-two"><label>Report de signal<input value={signal} onChange={(e) => setSignal(e.target.value)} placeholder="59" /></label><label>Date<input type="date" value={contactDate} onChange={(e) => setContactDate(e.target.value)} /></label></div><button type="button" className="qsl-add-button" onClick={() => onAddElement("text", { text: `QSL CONFIRMATION\nDE : ${callsign || "14SD006"}  ·  À : ${contactCall || "________"}\nDATE : ${contactDate}  ·  FRÉQUENCE : ${frequency}\nMODE : ${mode}  ·  SIGNAL : ${signal}\n73 & GOOD DX`, fontSize: Math.max(18, Math.round(document.width * .026)), fontWeight: 700, lineHeight: 1.42, width: Math.min(document.width - 50, 690), height: Math.min(document.height - 30, 240), x: Math.max(25, Math.round((document.width - Math.min(document.width - 50, 690)) / 2)), color: document.background.image ? "#ffffff" : "#28334b" })}><Plus size={16} /> Ajouter la fiche QSL</button></div>
            <div className="qsl-panel-footnote">73 & Good DX ! Chaque information reste librement modifiable après ajout.</div>
          </>}

          {activeTab === "elements" && <>
            <div className="panel-tip"><Sparkles size={17} /><span>Ajoutez des formes et donnez du caractère à votre création.</span></div>
            <div className="panel-section-title"><span>Formes de base</span></div>
            <div className="shape-grid">{shapes.map(({ type, label, icon: Icon }) => <button type="button" key={type} onClick={() => onAddElement(type)} title={`Ajouter ${label}`}><span><Icon size={33} strokeWidth={type === "line" ? 3 : 1.7} fill={type === "star" ? "currentColor" : "none"} /></span><small>{label}</small></button>)}</div>
            <div className="panel-section-title spaced"><span>Symboles & stickers</span></div>
            <div className="sticker-grid">{["✦", "✳", "♥", "☀", "★", "✿", "◆", "➳"].map((glyph, index) => <button type="button" key={index} onClick={() => onAddElement("text", { text: glyph, fontSize: 98, width: 150, height: 125, color: ["#8557ed", "#ef816c", "#f2a1b2", "#f6be62", "#526abc", "#9ebc9d", "#493e67", "#273e69"][index], textAlign: "center" })} aria-label={`Ajouter le symbole ${glyph}`}>{glyph}</button>)}</div>
            <div className="panel-section-title spaced"><span>Couleurs rapides</span></div>
            <div className="quick-color-grid">{colorPalette.slice(1, 11).map((color) => <button type="button" key={color} style={{ backgroundColor: color }} onClick={() => onAddElement("rectangle", { fill: color })} title={`Ajouter une forme ${color}`} />)}</div>
          </>}

          {activeTab === "text" && <>
            <div className="panel-tip"><Type size={17} /><span>Cliquez pour ajouter du texte. Double-cliquez sur le canevas pour le modifier.</span></div>
            <button type="button" className="add-text-button" onClick={() => onAddElement("text", { text: "Votre texte", fontSize: 46 })}><Plus size={18} /> Ajouter une zone de texte</button>
            <div className="panel-section-title spaced"><span>Styles de texte</span></div>
            <button type="button" className="text-preset title-preset" onClick={() => onAddElement("text", { text: "Votre titre", fontSize: 78, fontWeight: 800, width: 560, height: 110, x: Math.max(20, document.width / 2 - 280) })}>Ajouter un titre</button>
            <button type="button" className="text-preset subtitle-preset" onClick={() => onAddElement("text", { text: "Votre sous-titre", fontSize: 42, fontWeight: 600, width: 520, height: 70, x: Math.max(20, document.width / 2 - 260) })}>Ajouter un sous-titre</button>
            <button type="button" className="text-preset body-preset" onClick={() => onAddElement("text", { text: "Ajoutez un peu de texte ici", fontSize: 27, fontWeight: 400, width: 490, height: 95, x: Math.max(20, document.width / 2 - 245) })}>Ajouter du corps de texte</button>
            <div className="panel-section-title spaced"><span>Un peu de typographie</span></div>
            <button type="button" className="type-combo combo-serif" onClick={() => onAddElement("text", { text: "Une belle histoire", fontFamily: "Georgia", fontStyle: "italic", fontSize: 52, width: 550, height: 90, x: Math.max(20, document.width / 2 - 275) })}>Une belle histoire <small>Élégant & éditorial</small></button>
            <button type="button" className="type-combo combo-bold" onClick={() => onAddElement("text", { text: "BOLD IDEAS.", fontSize: 67, fontWeight: 800, width: 550, height: 90, x: Math.max(20, document.width / 2 - 275) })}>BOLD IDEAS. <small>Fort & moderne</small></button>
          </>}

          {activeTab === "photos" && <>
            <div className="panel-search"><Search size={17} /><input placeholder="Rechercher des photos..." aria-label="Rechercher des photos" value={photoSearch} onChange={(e) => setPhotoSearch(e.target.value)} /></div>
            <div className="panel-section-title"><span>Bibliothèque de photos</span><small>Libres d’utilisation</small></div>
            <div className="photo-grid">{filteredPhotos.map((photo) => <button type="button" key={photo.src} onClick={() => onAddPhoto(photo.src)} title={`Ajouter ${photo.title}`}>
              <img src={photo.src} alt={photo.title} loading="lazy" />
              <span><Plus size={15} /></span>
            </button>)}</div>
            {!filteredPhotos.length && <p className="panel-empty-text">Aucune photo trouvée.</p>}
            <div className="photo-credit">Photos : Pexels. Cliquez sur une photo pour l’ajouter au design.</div>
          </>}

          {activeTab === "uploads" && <>
            <input ref={uploadRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" multiple hidden onChange={(e) => { if (e.target.files?.length) onUpload(e.target.files); e.target.value = ""; }} />
            <button type="button" className="upload-dropzone" onClick={() => uploadRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) onUpload(e.dataTransfer.files); }}><span><Upload size={27} /></span><strong>Importez vos images</strong><small>Glissez-déposez ou cliquez pour parcourir vos fichiers</small><em>PNG, JPG, WEBP optimisées automatiquement · GIF ou SVG : 2 Mo max.</em></button>
            <div className="panel-section-title spaced"><span>Mes imports</span></div>
            {uploadedImages.length ? <div className="photo-grid uploaded-grid">{uploadedImages.map((src, index) => <button type="button" key={index} onClick={() => onAddPhoto(src)} title="Ajouter cette image"><img src={src} alt={`Image importée ${index + 1}`} /><span><Plus size={15} /></span></button>)}</div> : <div className="upload-empty"><ImageIcon size={29} /><p>Vos images importées apparaîtront ici.</p></div>}
          </>}

          {activeTab === "background" && <>
            <div className="panel-tip"><Palette size={17} /><span>Choisissez une couleur, un dégradé ou une photo pour votre arrière-plan.</span></div>
            <div className="panel-section-title"><span>Couleurs</span></div>
            <div className="background-color-grid">{colorPalette.map((color) => <button type="button" key={color} className={document.background.color === color && !document.background.image && !document.background.gradient ? "active" : ""} style={{ backgroundColor: color }} onClick={() => onBackground({ color })} title={color}>{document.background.color === color && !document.background.image && !document.background.gradient && <span>✓</span>}</button>)}<label className="custom-bg-color" title="Couleur personnalisée"><input type="color" value={/^#[0-9a-f]{6}$/i.test(document.background.color) ? document.background.color : "#ffffff"} onChange={(e) => onBackground({ color: e.target.value })} /><Plus size={20} /></label></div>
            <div className="panel-section-title spaced"><span>Dégradés</span></div>
            <div className="gradient-grid">{gradientPalette.map((gradient, index) => <button type="button" key={index} style={{ background: gradient }} onClick={() => onBackground({ color: "#ffffff", gradient })} title={`Dégradé ${index + 1}`} />)}</div>
            <div className="panel-section-title spaced"><span>Photos en fond</span></div>
            <div className="photo-grid background-photo-grid">{photoLibrary.map((photo) => <button type="button" key={photo.src} onClick={() => onBackground({ color: "#ffffff", image: photo.src })} title={`Utiliser ${photo.title} en fond`}><img src={photo.src} alt={photo.title} loading="lazy" /></button>)}</div>
          </>}

          {activeTab === "layers" && <>
            <div className="panel-tip"><Layers3 size={17} /><span>Organisez vos éléments. Ceux du haut apparaissent devant.</span></div>
            <div className="panel-section-title"><span>Éléments du design</span><small>{document.elements.length}</small></div>
            {document.elements.length ? <div className="layers-list">{[...document.elements].reverse().map((element) => <div key={element.id} className={`layer-row ${selectedId === element.id ? "selected" : ""}`}><button type="button" className="layer-select" onClick={() => onSelect(element.id)}><span className="layer-type-icon">{element.type === "text" ? <Type size={16} /> : element.type === "image" ? <ImageIcon size={16} /> : <Square size={16} />}</span><span>{elementLabel(element)}</span></button><button type="button" className="layer-control" onClick={() => onPatch(element.id, { hidden: !element.hidden })} title={element.hidden ? "Afficher" : "Masquer"}>{element.hidden ? <EyeOff size={15} /> : <Eye size={15} />}</button><button type="button" className="layer-control" onClick={() => onPatch(element.id, { locked: !element.locked })} title={element.locked ? "Déverrouiller" : "Verrouiller"}>{element.locked ? <Lock size={14} /> : <Unlock size={14} />}</button></div>)}</div> : <div className="upload-empty"><Layers3 size={29} /><p>Ajoutez des éléments pour les retrouver ici.</p></div>}
            {selectedId && <div className="layer-order-buttons"><button type="button" onClick={() => onMoveLayer(selectedId, 1)}><ArrowUp size={16} /> Avancer</button><button type="button" onClick={() => onMoveLayer(selectedId, -1)}><ArrowDown size={16} /> Reculer</button></div>}
          </>}

          {activeTab === "projects" && <>
            <div className="panel-tip"><FolderOpen size={17} /><span>Retrouvez vos créations et passez de l’une à l’autre.</span></div>
            <div className="panel-section-title"><span>Vos projets récents</span><small>{recentProjects.length}</small></div>
            {recentProjects.length ? <div className="sidebar-project-list">{recentProjects.map((project) => <button type="button" key={project.id} onClick={() => onOpenProject(project)}><span className="sidebar-project-preview"><DesignPreview document={project.document} /></span><span><strong>{project.title}</strong><small>{project.category}</small></span></button>)}</div> : <div className="upload-empty"><FolderOpen size={29} /><p>Vos projets apparaîtront ici.</p></div>}
          </>}
        </div>
      </aside>}
    </div>
  );
}
