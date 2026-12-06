"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlignCenter, AlignLeft, AlignRight, ArrowLeft, ArrowRight, Check, ChevronDown,
  Cloud, CloudCheck, Copy, Download, Eye, HelpCircle, Link2, Mail, Maximize2,
  Minus, Plus, Redo2, Share2, Sparkles, Trash2, Undo2, X, ZoomIn, ZoomOut,
} from "lucide-react";
import { CanvasSurface, DesignPreview, elementLabel } from "@/components/design-canvas";
import EditorInspector from "@/components/editor-inspector";
import EditorSidebar from "@/components/editor-sidebar";
import type { EditorTab } from "@/components/editor-sidebar";
import { cloneDocument, colorPalette, formatPresets, makeId, newElement } from "@/lib/designs";
import type { DesignDocument, DesignElement, DesignTemplate, ElementType, Project } from "@/lib/designs";
import { prepareImageUpload } from "@/lib/image-upload";
import { DesignTooLargeError, editorUrl, fetchProject, fetchProjects, getWorkspaceId, updateProject } from "@/lib/workspace";

function isTypingTarget(target: EventTarget | null) {
  return target instanceof HTMLElement && !!target.closest("input, textarea, select, [contenteditable='true']");
}

function fileName(title: string) {
  return title.toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "qsl-facile-design";
}

function downloadData(dataUrl: string, name: string) {
  const link = document.createElement("a");
  link.download = name;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export default function Editor({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [document, setDocument] = useState<DesignDocument | null>(null);
  const documentRef = useRef<DesignDocument | null>(null);
  const [title, setTitle] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<EditorTab>("templates");
  const [panelOpen, setPanelOpen] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [fitScale, setFitScale] = useState(0.7);
  const [zoom, setZoom] = useState(1);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">("saved");
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [resizeOpen, setResizeOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState("");
  const [copied, setCopied] = useState(false);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [customWidth, setCustomWidth] = useState(900);
  const [customHeight, setCustomHeight] = useState(540);
  const historyRef = useRef<{ past: DesignDocument[]; future: DesignDocument[] }>({ past: [], future: [] });
  const [historyState, setHistoryState] = useState({ canUndo: false, canRedo: false });
  const copiedElementRef = useRef<DesignElement | null>(null);
  const currentCallsignRef = useRef("14SD006");
  const initialSaveRef = useRef(true);
  const saveRevisionRef = useRef(0);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const id = new URLSearchParams(window.location.search).get("w") || getWorkspaceId();
    Promise.all([fetchProject(projectId, id), fetchProjects(id).catch(() => [] as Project[])]).then(([loadedProject, list]) => {
      if (cancelled) return;
      setWorkspaceId(id);
      setProject(loadedProject);
      documentRef.current = loadedProject.document;
      setDocument(loadedProject.document);
      setTitle(loadedProject.title);
      setCustomWidth(loadedProject.document.width);
      setCustomHeight(loadedProject.document.height);
      setRecentProjects(list);
      setUploadedImages(loadedProject.document.elements.filter((item) => item.type === "image" && item.src?.startsWith("data:")).map((item) => item.src!).slice(0, 12));
      setLoading(false);
    }).catch((error) => {
      if (cancelled) return;
      setLoadError(error instanceof Error ? error.message : "Impossible d’ouvrir ce design.");
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [projectId]);

  useEffect(() => {
    if (!project || !document || !workspaceId) return;
    if (initialSaveRef.current) { initialSaveRef.current = false; return; }
    const revision = ++saveRevisionRef.current;
    const timer = setTimeout(async () => {
      try {
        await updateProject(projectId, workspaceId, { title, document });
        if (revision === saveRevisionRef.current) setSaveStatus("saved");
      } catch (error) {
        if (revision === saveRevisionRef.current) setSaveStatus("error");
        if (error instanceof DesignTooLargeError) setToast(error.message);
      }
    }, 850);
    return () => clearTimeout(timer);
  }, [document, title, workspaceId, projectId, project]);

  const designWidth = document?.width;
  const designHeight = document?.height;
  useEffect(() => {
    if (!designWidth || !designHeight || !stageRef.current) return;
    const stage = stageRef.current;
    const calculate = () => {
      const availableWidth = Math.max(200, stage.clientWidth - 110);
      const availableHeight = Math.max(200, stage.clientHeight - 122);
      setFitScale(Math.max(0.08, Math.min(availableWidth / designWidth, availableHeight / designHeight, 1.2)));
    };
    const observer = new ResizeObserver(calculate);
    observer.observe(stage);
    calculate();
    return () => observer.disconnect();
  }, [designWidth, designHeight, panelOpen, inspectorOpen]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3800);
    return () => clearTimeout(timer);
  }, [toast]);

  const recordSnapshot = useCallback((snapshot: DesignDocument) => {
    historyRef.current.past = [...historyRef.current.past.slice(-49), snapshot];
    historyRef.current.future = [];
    setHistoryState({ canUndo: true, canRedo: false });
  }, []);

  const applyDocument = useCallback((next: DesignDocument, record = true) => {
    if (!documentRef.current) return;
    if (record) recordSnapshot(documentRef.current);
    documentRef.current = next;
    setDocument(next);
    setSaveStatus("saving");
  }, [recordSnapshot]);

  const patchElement = useCallback((id: string, changes: Partial<DesignElement>, record = true) => {
    const current = documentRef.current;
    if (!current || !current.elements.some((element) => element.id === id)) return;
    applyDocument({ ...current, elements: current.elements.map((element) => element.id === id ? { ...element, ...changes } : element) }, record);
  }, [applyDocument]);

  const undo = useCallback(() => {
    const previous = historyRef.current.past.pop();
    if (!previous || !documentRef.current) return;
    historyRef.current.future.push(documentRef.current);
    documentRef.current = previous;
    setDocument(previous);
    setSelectedId(null);
    setEditingId(null);
    setSaveStatus("saving");
    setHistoryState({ canUndo: historyRef.current.past.length > 0, canRedo: true });
  }, []);

  const redo = useCallback(() => {
    const next = historyRef.current.future.pop();
    if (!next || !documentRef.current) return;
    historyRef.current.past.push(documentRef.current);
    documentRef.current = next;
    setDocument(next);
    setSelectedId(null);
    setEditingId(null);
    setSaveStatus("saving");
    setHistoryState({ canUndo: true, canRedo: historyRef.current.future.length > 0 });
  }, []);

  const addElement = useCallback((type: ElementType, overrides: Partial<DesignElement> = {}) => {
    const current = documentRef.current;
    if (!current) return;
    const element = newElement(type, current, overrides);
    applyDocument({ ...current, elements: [...current.elements, element] });
    setSelectedId(element.id);
    setEditingId(null);
  }, [applyDocument]);

  const addPhoto = useCallback((src: string) => addElement("image", { src }), [addElement]);

  async function handleUpload(files: FileList | File[]) {
    const list = Array.from(files);
    let added = 0;
    for (const file of list) {
      try {
        const dataUrl = await prepareImageUpload(file);
        setUploadedImages((current) => [dataUrl, ...current].slice(0, 15));
        addPhoto(dataUrl);
        added++;
      } catch (error) {
        setToast(error instanceof Error ? error.message : "Impossible d’importer cette image.");
      }
    }
    if (added) { setActiveTab("uploads"); setPanelOpen(true); setToast(`${added} image${added > 1 ? "s" : ""} ajoutée${added > 1 ? "s" : ""} au design.`); }
  }

  function replaceCallsign(callsign: string) {
    const current = documentRef.current;
    if (!current) return;
    const previous = currentCallsignRef.current;
    const hasCallsign = current.elements.some((element) => element.type === "text" && (element.text?.includes(previous) || element.text?.includes("14SD006")));
    if (hasCallsign) {
      applyDocument({ ...current, elements: current.elements.map((element) => {
        if (element.type !== "text" || !element.text) return element;
        return { ...element, text: element.text.split(previous).join(callsign).split("14SD006").join(callsign) };
      }) });
    } else {
      addElement("text", { text: callsign, fontSize: Math.max(40, Math.round(current.width * .085)), fontWeight: 800, width: Math.min(current.width - 50, 760), height: 110, color: current.background.image ? "#ffffff" : "#28334b" });
    }
    currentCallsignRef.current = callsign;
    setToast(`Indicatif ${callsign} appliqué au design.`);
  }

  function replaceTemplate(template: DesignTemplate) {
    const current = documentRef.current;
    if (current?.elements.length && !window.confirm("Remplacer votre design actuel par ce modèle ? Vous pourrez annuler cette action.")) return;
    applyDocument(cloneDocument(template.document));
    setTitle(template.title);
    setSelectedId(null);
    setToast("Modèle appliqué. Personnalisez-le à votre façon !");
  }

  function changeBackground(background: DesignDocument["background"]) {
    const current = documentRef.current;
    if (current) applyDocument({ ...current, background });
  }

  const deleteElement = useCallback((id: string) => {
    const current = documentRef.current;
    if (!current) return;
    applyDocument({ ...current, elements: current.elements.filter((element) => element.id !== id) });
    setSelectedId((selected) => selected === id ? null : selected);
    setEditingId(null);
  }, [applyDocument]);

  const duplicateElement = useCallback((id: string) => {
    const current = documentRef.current;
    const element = current?.elements.find((item) => item.id === id);
    if (!current || !element) return;
    const duplicate = { ...element, id: makeId(), x: element.x + 24, y: element.y + 24, locked: false };
    applyDocument({ ...current, elements: [...current.elements, duplicate] });
    setSelectedId(duplicate.id);
  }, [applyDocument]);

  function moveLayer(id: string, direction: 1 | -1) {
    const current = documentRef.current;
    if (!current) return;
    const index = current.elements.findIndex((element) => element.id === id);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= current.elements.length) return;
    const elements = [...current.elements];
    [elements[index], elements[nextIndex]] = [elements[nextIndex], elements[index]];
    applyDocument({ ...current, elements });
  }

  function resizeDesign(width: number, height: number) {
    const current = documentRef.current;
    if (!current || width < 100 || height < 100 || width > 4000 || height > 4000) return;
    const sx = width / current.width;
    const sy = height / current.height;
    const elements = current.elements.map((element) => ({
      ...element,
      x: Math.round(element.x * sx), y: Math.round(element.y * sy),
      width: Math.max(5, Math.round(element.width * sx)), height: Math.max(5, Math.round(element.height * sy)),
      fontSize: element.fontSize ? Math.max(8, Math.round(element.fontSize * Math.min(sx, sy))) : element.fontSize,
    }));
    applyDocument({ ...current, width, height, elements });
    setCustomWidth(width);
    setCustomHeight(height);
    setResizeOpen(false);
    setZoom(1);
    setToast(`Format modifié en ${width} × ${height} px.`);
  }

  function startPointerAction(event: ReactPointerEvent<HTMLDivElement>, element: DesignElement, mode: "drag" | "resize") {
    event.stopPropagation();
    if (event.button !== 0) return;
    setSelectedId(element.id);
    setEditingId(null);
    if (element.locked) { setToast("Déverrouillez cet élément pour le déplacer."); return; }
    event.preventDefault();
    const initialDocument = documentRef.current;
    if (!initialDocument) return;
    const startX = event.clientX;
    const startY = event.clientY;
    const startElement = { ...element };
    const scale = Math.max(0.05, fitScale * zoom);
    let recorded = false;
    const onMove = (moveEvent: PointerEvent) => {
      const dx = (moveEvent.clientX - startX) / scale;
      const dy = (moveEvent.clientY - startY) / scale;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
      if (!recorded) { recordSnapshot(initialDocument); recorded = true; }
      const latest = documentRef.current;
      if (!latest) return;
      let changes: Partial<DesignElement>;
      if (mode === "drag") {
        changes = { x: Math.round(startElement.x + dx), y: Math.round(startElement.y + dy) };
      } else {
        let width = Math.max(20, Math.round(startElement.width + dx));
        let height = Math.max(12, Math.round(startElement.height + dy));
        if (moveEvent.shiftKey) height = Math.max(12, Math.round(width * startElement.height / startElement.width));
        changes = { width, height };
      }
      applyDocument({ ...latest, elements: latest.elements.map((item) => item.id === element.id ? { ...item, ...changes } : item) }, false);
    };
    const onUp = () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      if (mod && key === "z") { event.preventDefault(); if (event.shiftKey) redo(); else undo(); return; }
      if (mod && key === "y") { event.preventDefault(); redo(); return; }
      if (mod && key === "s") {
        event.preventDefault();
        if (documentRef.current && workspaceId) updateProject(projectId, workspaceId, { title, document: documentRef.current }).then(() => setSaveStatus("saved")).catch(() => setSaveStatus("error"));
        return;
      }
      if (event.key === "Escape") { setSelectedId(null); setEditingId(null); setDownloadOpen(false); return; }
      if (!selectedId) return;
      if (mod && key === "d") { event.preventDefault(); duplicateElement(selectedId); return; }
      if (mod && key === "c") { event.preventDefault(); copiedElementRef.current = { ...documentRef.current?.elements.find((item) => item.id === selectedId)! }; return; }
      if (mod && key === "v" && copiedElementRef.current && documentRef.current) {
        event.preventDefault();
        const current = documentRef.current;
        const copy = { ...copiedElementRef.current, id: makeId(), x: copiedElementRef.current.x + 24, y: copiedElementRef.current.y + 24 };
        copiedElementRef.current = copy;
        applyDocument({ ...current, elements: [...current.elements, copy] });
        setSelectedId(copy.id);
        return;
      }
      if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); deleteElement(selectedId); return; }
      const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (arrows[event.key]) {
        event.preventDefault();
        const element = documentRef.current?.elements.find((item) => item.id === selectedId);
        if (element && !element.locked) patchElement(selectedId, { x: element.x + arrows[event.key][0] * (event.shiftKey ? 10 : 1), y: element.y + arrows[event.key][1] * (event.shiftKey ? 10 : 1) });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedId, undo, redo, duplicateElement, deleteElement, patchElement, applyDocument, workspaceId, projectId, title]);

  async function exportDesign(format: "png" | "jpeg" | "svg" | "pdf") {
    if (!surfaceRef.current || !document) return;
    setDownloadOpen(false);
    setExporting(true);
    try {
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const htmlToImage = await import("html-to-image");
      const node = surfaceRef.current;
      if (!node) return;
      const options = {
        cacheBust: true,
        pixelRatio: document.width * document.height > 2500000 ? 1 : 2,
        filter: (element: HTMLElement) => !(element instanceof HTMLElement && element.dataset.exportIgnore === "true"),
      };
      const name = fileName(title);
      if (format === "pdf") {
        const png = await htmlToImage.toPng(node, options);
        const { jsPDF } = await import("jspdf");
        const pdf = new jsPDF({ orientation: document.width >= document.height ? "landscape" : "portrait", unit: "px", format: [document.width, document.height], compress: true });
        pdf.addImage(png, "PNG", 0, 0, document.width, document.height);
        pdf.save(`${name}.pdf`);
      } else {
        const dataUrl = format === "png" ? await htmlToImage.toPng(node, options)
          : format === "jpeg" ? await htmlToImage.toJpeg(node, { ...options, quality: 0.95, backgroundColor: "#ffffff" })
            : await htmlToImage.toSvg(node, options);
        downloadData(dataUrl, `${name}.${format === "jpeg" ? "jpg" : format}`);
      }
      setToast("Votre design a été téléchargé !");
    } catch (error) {
      console.error("Export failed", error);
      setToast("L’export a échoué. Réessayez avec un autre format.");
    } finally {
      setExporting(false);
    }
  }

  async function navigateSafely(path: string) {
    if (documentRef.current && workspaceId) {
      try {
        await updateProject(projectId, workspaceId, { title, document: documentRef.current });
        setSaveStatus("saved");
      } catch (error) {
        setToast(error instanceof DesignTooLargeError ? error.message : "Enregistrement impossible. Réessayez avant de quitter le design.");
        setSaveStatus("error");
        return;
      }
    }
    router.push(path);
  }

  async function copyShareLink() {
    const url = `${window.location.origin}/editor/${projectId}?w=${encodeURIComponent(workspaceId)}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const input = window.document.createElement("textarea");
      input.value = url;
      window.document.body.appendChild(input);
      input.select();
      window.document.execCommand("copy");
      input.remove();
    }
    setCopied(true);
    setToast("Lien copié dans le presse-papiers.");
    setTimeout(() => setCopied(false), 2500);
  }

  if (loading) return <div className="editor-loading"><span className="editor-loading-brand"><Sparkles size={26} /> QSL Facile<span>.</span></span><span className="loading-spinner" /><p>Ouverture de votre studio de création...</p></div>;
  if (loadError || !document) return <div className="editor-error"><span><Sparkles size={28} /></span><h1>Design introuvable</h1><p>{loadError || "Ce projet n’est plus disponible."}</p><button type="button" onClick={() => router.push("/")}><ArrowLeft size={17} /> Retour à l’accueil</button></div>;

  const selected = document.elements.find((element) => element.id === selectedId) || null;
  const displayScale = fitScale * zoom;
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/editor/${projectId}?w=${encodeURIComponent(workspaceId)}` : "";
  const safeColor = (value?: string) => /^#[0-9a-f]{6}$/i.test(value || "") ? value! : "#7950ed";

  return <div className="editor-app">
    <header className="editor-topbar">
      <div className="editor-top-left"><button type="button" className="editor-back" onClick={() => navigateSafely("/")} title="Retour à l’accueil"><ArrowLeft size={19} /></button><span className="editor-brand"><span><Sparkles size={19} strokeWidth={2.6} /></span><strong>QSL <b>Facile</b><i>.</i></strong></span><span className="editor-top-divider" /><div className="editor-document-name"><input value={title} onChange={(event) => { setTitle(event.target.value); setSaveStatus("saving"); }} maxLength={120} aria-label="Nom du design" title="Cliquez pour renommer le design" /><span className={`save-indicator ${saveStatus}`}>{saveStatus === "saved" ? <CloudCheck size={14} /> : <Cloud size={14} />}{saveStatus === "saved" ? "Enregistré" : saveStatus === "saving" ? "Enregistrement..." : "Échec de sauvegarde"}</span></div></div>
      <div className="editor-top-center"><button type="button" className="top-icon-button" onClick={undo} disabled={!historyState.canUndo} title="Annuler (Ctrl+Z)"><Undo2 size={19} /></button><button type="button" className="top-icon-button" onClick={redo} disabled={!historyState.canRedo} title="Rétablir (Ctrl+Y)"><Redo2 size={19} /></button><span className="editor-top-divider" /><button type="button" className="editor-size-button" onClick={() => setResizeOpen(true)} title="Modifier les dimensions">{document.width} × {document.height} px <ChevronDown size={14} /></button></div>
      <div className="editor-top-right"><button type="button" className="editor-preview-button" onClick={() => setPreviewOpen(true)}><Eye size={17} /><span>Aperçu</span></button><button type="button" className="editor-share-button" onClick={() => setShareOpen(true)}><Share2 size={17} /><span>Partager</span></button><div className="download-wrap"><button type="button" className="editor-download-button" onClick={() => setDownloadOpen(!downloadOpen)}><Download size={17} /><span>{exporting ? "Export..." : "Télécharger"}</span><ChevronDown size={15} /></button>{downloadOpen && <div className="download-menu"><strong>Télécharger votre design</strong><p>Choisissez un format de fichier</p><button type="button" onClick={() => exportDesign("png")}><span className="filetype filetype-png">PNG</span><span><b>Image PNG</b><small>Image haute qualité pour vos créations</small></span></button><button type="button" onClick={() => exportDesign("jpeg")}><span className="filetype filetype-jpg">JPG</span><span><b>Image JPG</b><small>Fichier léger et facile à partager</small></span></button><button type="button" onClick={() => exportDesign("pdf")}><span className="filetype filetype-pdf">PDF</span><span><b>Document PDF</b><small>Idéal pour l’impression</small></span></button><button type="button" onClick={() => exportDesign("svg")}><span className="filetype filetype-svg">SVG</span><span><b>Image SVG</b><small>Format SVG pour le web</small></span></button></div>}</div><span className="editor-avatar" title="14SD006 Bruno">B</span></div>
    </header>

    <div className="editor-body">
      <EditorSidebar document={document} activeTab={activeTab} open={panelOpen} selectedId={selectedId} recentProjects={recentProjects} uploadedImages={uploadedImages} onTabClick={(tab) => { if (activeTab === tab) setPanelOpen(!panelOpen); else { setActiveTab(tab); setPanelOpen(true); } }} onClose={() => setPanelOpen(false)} onTemplate={replaceTemplate} onAddElement={addElement} onAddPhoto={addPhoto} onReplaceCallsign={replaceCallsign} onUpload={handleUpload} onBackground={changeBackground} onSelect={(id) => { setSelectedId(id); setEditingId(null); }} onPatch={patchElement} onMoveLayer={moveLayer} onOpenProject={(other) => navigateSafely(editorUrl(other))} />

      <div className="editor-main-area">
        <div className="editor-contextbar">
          {selected ? <div className="context-controls"><span className="context-element-name">{elementLabel(selected)}</span><span className="context-separator" />{selected.type === "text" && <><select aria-label="Police" value={selected.fontFamily || "DM Sans"} onChange={(e) => patchElement(selected.id, { fontFamily: e.target.value })}><option value="DM Sans">DM Sans</option><option value="Georgia">Georgia</option><option value="Arial">Arial</option><option value="Times New Roman">Times New Roman</option><option value="Courier New">Courier New</option><option value="Impact">Impact</option></select><div className="context-size-stepper"><button type="button" onClick={() => patchElement(selected.id, { fontSize: Math.max(8, (selected.fontSize || 40) - 2) })}><Minus size={14} /></button><input aria-label="Taille de police" type="number" min="8" max="500" value={selected.fontSize || 40} onChange={(e) => patchElement(selected.id, { fontSize: Number(e.target.value) || 8 })} /><button type="button" onClick={() => patchElement(selected.id, { fontSize: Math.min(500, (selected.fontSize || 40) + 2) })}><Plus size={14} /></button></div><button type="button" className={`context-icon ${selected.fontWeight && selected.fontWeight >= 700 ? "active" : ""}`} onClick={() => patchElement(selected.id, { fontWeight: (selected.fontWeight || 400) >= 700 ? 400 : 800 })} title="Gras"><strong>B</strong></button><button type="button" className={`context-icon ${selected.fontStyle === "italic" ? "active" : ""}`} onClick={() => patchElement(selected.id, { fontStyle: selected.fontStyle === "italic" ? "normal" : "italic" })} title="Italique"><i>I</i></button><span className="context-separator" /><button type="button" className="context-icon" onClick={() => patchElement(selected.id, { textAlign: "left" })} title="Aligner à gauche"><AlignLeft size={17} /></button><button type="button" className="context-icon" onClick={() => patchElement(selected.id, { textAlign: "center" })} title="Centrer"><AlignCenter size={17} /></button><button type="button" className="context-icon" onClick={() => patchElement(selected.id, { textAlign: "right" })} title="Aligner à droite"><AlignRight size={17} /></button></>}{selected.type !== "image" && <label className="context-color" title="Couleur"><input type="color" value={safeColor(selected.type === "text" ? selected.color : selected.fill)} onChange={(e) => patchElement(selected.id, selected.type === "text" ? { color: e.target.value } : { fill: e.target.value })} /><span>Couleur</span></label>}{selected.type === "image" && <button type="button" className="context-text-button" onClick={() => setInspectorOpen(true)}>Effets & réglages</button>}<span className="context-separator" /><button type="button" className="context-icon" onClick={() => duplicateElement(selected.id)} title="Dupliquer"><Copy size={17} /></button><button type="button" className="context-icon" onClick={() => deleteElement(selected.id)} title="Supprimer"><Trash2 size={17} /></button><button type="button" className="context-settings-button" onClick={() => setInspectorOpen(!inspectorOpen)}>Propriétés <ChevronDown size={14} /></button></div> : <div className="context-controls"><span className="context-element-name">Arrière-plan</span><span className="context-separator" /><button type="button" className="context-background" onClick={() => { setActiveTab("background"); setPanelOpen(true); }}><span style={{ background: document.background.gradient || (document.background.image ? `url('${document.background.image}') center/cover` : document.background.color) }} /> Modifier le fond</button><span className="context-separator" /><span className="context-palette-label">Couleurs rapides</span>{colorPalette.slice(0, 7).map((color) => <button type="button" key={color} className="context-swatch" style={{ background: color }} onClick={() => changeBackground({ color })} title={`Fond ${color}`} />)}<button type="button" className="context-settings-button" onClick={() => setResizeOpen(true)}>Redimensionner <Maximize2 size={14} /></button></div>}
        </div>

        <div className="editor-stage" ref={stageRef} onPointerDown={(e) => { if (e.target === e.currentTarget) { setSelectedId(null); setEditingId(null); } }}>
          <div className="canvas-stack"><div className="canvas-caption"><span>{title || "Design sans titre"}</span><span>{document.width} × {document.height} px</span></div><div className="editor-canvas-frame" style={{ width: document.width * displayScale, height: document.height * displayScale }}><div style={{ width: document.width, height: document.height, transform: `scale(${displayScale})`, transformOrigin: "top left" }}><CanvasSurface document={document} canvasRef={surfaceRef} selectedId={selectedId} editingId={editingId} exporting={exporting} interactive onCanvasPointerDown={(e) => { if (e.target === e.currentTarget) { setSelectedId(null); setEditingId(null); } }} onElementPointerDown={(e, element) => startPointerAction(e, element, "drag")} onResizePointerDown={(e, element) => startPointerAction(e, element, "resize")} onElementDoubleClick={(element) => { setSelectedId(element.id); if (element.type === "text" && !element.locked) setEditingId(element.id); }} onTextCommit={(element, value) => { setEditingId(null); if (value !== element.text) patchElement(element.id, { text: value }); }} /></div></div><div className="canvas-caption-bottom"><Sparkles size={13} /> Astuce : double-cliquez sur un texte pour le modifier directement.</div></div>
        </div>

        <div className="editor-bottombar"><div className="bottom-left"><span className="page-counter">Page 1 sur 1</span><span className="bottom-separator" /><span className="bottom-save"><span className={saveStatus === "saved" ? "saved-dot" : "saving-dot"} /> {saveStatus === "saved" ? "Modifications enregistrées" : saveStatus === "saving" ? "Enregistrement en cours" : "Vérifiez votre connexion"}</span></div><div className="bottom-zoom"><button type="button" onClick={() => setZoom((value) => Math.max(0.25, Number((value - 0.15).toFixed(2))))} title="Dézoomer"><ZoomOut size={17} /></button><input type="range" min="0.25" max="2.5" step="0.05" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="Zoom" /><button type="button" onClick={() => setZoom((value) => Math.min(2.5, Number((value + 0.15).toFixed(2))))} title="Zoomer"><ZoomIn size={17} /></button><button type="button" className="zoom-value" onClick={() => setZoom(1)} title="Adapter à l’écran">{Math.round(displayScale * 100)} %</button><button type="button" onClick={() => setZoom(1)} title="Adapter à l'écran"><Maximize2 size={16} /></button></div><div className="bottom-right"><button type="button" onClick={() => setHelpOpen(true)}><HelpCircle size={17} /> <span>Aide & raccourcis</span></button></div></div>
      </div>

      {inspectorOpen && <EditorInspector element={selected} document={document} onClose={() => setInspectorOpen(false)} onPatch={patchElement} onDelete={deleteElement} onDuplicate={duplicateElement} onMoveLayer={moveLayer} />}
    </div>

    {shareOpen && <div className="modal-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) setShareOpen(false); }}><div className="editor-dialog share-dialog" role="dialog" aria-modal="true" aria-labelledby="share-title"><div className="dialog-top"><span className="dialog-icon"><Share2 size={21} /></span><button type="button" onClick={() => setShareOpen(false)} aria-label="Fermer"><X size={20} /></button></div><h2 id="share-title">Partager votre création</h2><p>Invitez quelqu’un à découvrir et personnaliser votre design.</p><div className="share-access"><span><Link2 size={19} /></span><div><strong>Toute personne avec le lien</strong><small>Peut consulter et modifier ce design</small></div><Check size={18} /></div><label className="share-link-label">Lien du design<div className="share-link-box"><input value={shareUrl} readOnly onFocus={(e) => e.target.select()} /><button type="button" onClick={copyShareLink}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? "Copié !" : "Copier"}</button></div></label><a className="share-email" href={`mailto:?subject=${encodeURIComponent(`Découvrez mon design QSL Facile : ${title}`)}&body=${encodeURIComponent(`Voici mon design : ${shareUrl}`)}`}><Mail size={17} /> Partager par e-mail <ArrowRight size={16} /></a></div></div>}

    {resizeOpen && <div className="modal-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) setResizeOpen(false); }}><div className="editor-dialog resize-dialog" role="dialog" aria-modal="true" aria-labelledby="resize-title"><div className="dialog-top"><span className="dialog-icon"><Maximize2 size={21} /></span><button type="button" onClick={() => setResizeOpen(false)} aria-label="Fermer"><X size={20} /></button></div><h2 id="resize-title">Redimensionner le design</h2><p>Choisissez un format. Vos éléments seront adaptés aux nouvelles dimensions.</p><div className="resize-preset-list">{formatPresets.map((format) => <button type="button" key={format.id} onClick={() => resizeDesign(format.width, format.height)}><span>{format.label}</span><small>{format.width} × {format.height} px</small><ArrowRight size={16} /></button>)}</div><div className="resize-custom"><strong>Dimensions personnalisées</strong><div><label>Largeur <input type="number" min="100" max="4000" value={customWidth} onChange={(e) => setCustomWidth(Number(e.target.value))} /></label><span>×</span><label>Hauteur <input type="number" min="100" max="4000" value={customHeight} onChange={(e) => setCustomHeight(Number(e.target.value))} /></label><button type="button" disabled={customWidth < 100 || customHeight < 100 || customWidth > 4000 || customHeight > 4000} onClick={() => resizeDesign(customWidth, customHeight)}>Appliquer</button></div></div></div></div>}

    {previewOpen && <div className="preview-overlay"><div className="preview-topbar"><span><Eye size={19} /> Aperçu du design</span><button type="button" onClick={() => setPreviewOpen(false)}><X size={20} /> Fermer l’aperçu</button></div><div className="preview-center"><div className="preview-artboard" style={{ width: Math.min(900, document.width, (typeof window !== "undefined" ? window.innerHeight : 800) * .7 * document.width / document.height) }}><DesignPreview document={document} /></div></div><div className="preview-footer">{title} · {document.width} × {document.height} px</div></div>}

    {helpOpen && <div className="modal-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) setHelpOpen(false); }}><div className="editor-dialog help-dialog" role="dialog" aria-modal="true"><div className="dialog-top"><span className="dialog-icon"><HelpCircle size={21} /></span><button type="button" onClick={() => setHelpOpen(false)} aria-label="Fermer"><X size={20} /></button></div><h2>Aide & raccourcis</h2><p>Quelques gestes pour créer plus vite.</p><div className="shortcut-list">{[["Annuler", "Ctrl + Z"], ["Rétablir", "Ctrl + Y"], ["Dupliquer l’élément", "Ctrl + D"], ["Copier / coller", "Ctrl + C / V"], ["Enregistrer", "Ctrl + S"], ["Supprimer", "Suppr"], ["Déplacer", "Touches fléchées"], ["Déplacer de 10 px", "Maj + flèches"], ["Éditer un texte", "Double-clic"], ["Garder les proportions", "Maj + redimensionner"]].map(([action, shortcut]) => <div key={action}><span>{action}</span><kbd>{shortcut}</kbd></div>)}</div><a href="mailto:bruno312design@gmail.com" className="help-contact"><Mail size={17} /> Contacter 14SD006 Bruno</a></div></div>}

    {toast && <div className="toast-message editor-toast"><Check size={17} /> {toast}<button type="button" onClick={() => setToast("")} aria-label="Fermer"><X size={14} /></button></div>}
  </div>;
}
