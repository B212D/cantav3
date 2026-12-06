"use client";

import {
  AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowUp, Copy, Eye, EyeOff,
  FlipHorizontal, FlipVertical, Layers3, Lock, Trash2, Unlock, X,
} from "lucide-react";
import { elementLabel } from "@/components/design-canvas";
import type { DesignDocument, DesignElement } from "@/lib/designs";

const fonts = ["DM Sans", "Georgia", "Arial", "Times New Roman", "Courier New", "Impact"];

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const safeValue = /^#[0-9a-f]{6}$/i.test(value) ? value : "#7950ed";
  return <label className="inspector-color-row"><span>{label}</span><span className="inspector-color-control"><input type="color" value={safeValue} onChange={(e) => onChange(e.target.value)} /><span>{value}</span></span></label>;
}

function NumberField({ label, value, onChange, min = -4000, max = 4000 }: { label: string; value: number; onChange: (value: number) => void; min?: number; max?: number }) {
  return <label className="inspector-number-field"><span>{label}</span><input type="number" value={Math.round(value)} min={min} max={max} onChange={(e) => { const next = Number(e.target.value); if (Number.isFinite(next)) onChange(Math.max(min, Math.min(max, next))); }} /></label>;
}

export default function EditorInspector({ element, document, onClose, onPatch, onDelete, onDuplicate, onMoveLayer }: {
  element: DesignElement | null;
  document: DesignDocument;
  onClose: () => void;
  onPatch: (id: string, changes: Partial<DesignElement>) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onMoveLayer: (id: string, direction: 1 | -1) => void;
}) {
  const patch = (changes: Partial<DesignElement>) => { if (element) onPatch(element.id, changes); };
  return <aside className="editor-inspector">
    <div className="inspector-header"><div><span className="panel-kicker">PERSONNALISER</span><h2>{element ? elementLabel(element) : "Propriétés"}</h2></div><button type="button" onClick={onClose} aria-label="Fermer les propriétés"><X size={19} /></button></div>
    {element ? <div className="inspector-scroll">
      {element.type === "text" && <section className="inspector-section"><h3>Contenu</h3><textarea className="inspector-textarea" value={element.text || ""} onChange={(e) => patch({ text: e.target.value })} rows={3} aria-label="Texte de l'élément" /><label className="inspector-label">Police<select value={fonts.includes(element.fontFamily || "") ? element.fontFamily : "DM Sans"} onChange={(e) => patch({ fontFamily: e.target.value })}>{fonts.map((font) => <option value={font} key={font}>{font}</option>)}</select></label><div className="inspector-two-col"><NumberField label="Taille" value={element.fontSize || 40} min={8} max={500} onChange={(fontSize) => patch({ fontSize })} /><NumberField label="Espacement" value={element.letterSpacing || 0} min={-20} max={100} onChange={(letterSpacing) => patch({ letterSpacing })} /></div><label className="inspector-label">Interligne <span>{(element.lineHeight || 1.15).toFixed(2)}</span><input type="range" min="0.7" max="2.5" step="0.05" value={element.lineHeight || 1.15} onChange={(e) => patch({ lineHeight: Number(e.target.value) })} /></label><div className="inspector-toggle-row"><button type="button" className={(element.fontWeight || 400) >= 700 ? "active" : ""} onClick={() => patch({ fontWeight: (element.fontWeight || 400) >= 700 ? 400 : 800 })}><strong>B</strong> Gras</button><button type="button" className={element.fontStyle === "italic" ? "active" : ""} onClick={() => patch({ fontStyle: element.fontStyle === "italic" ? "normal" : "italic" })}><i>I</i> Italique</button></div><div className="inspector-align-row"><button type="button" className={element.textAlign === "left" || !element.textAlign ? "active" : ""} onClick={() => patch({ textAlign: "left" })} title="Aligner à gauche"><AlignLeft size={18} /></button><button type="button" className={element.textAlign === "center" ? "active" : ""} onClick={() => patch({ textAlign: "center" })} title="Centrer"><AlignCenter size={18} /></button><button type="button" className={element.textAlign === "right" ? "active" : ""} onClick={() => patch({ textAlign: "right" })} title="Aligner à droite"><AlignRight size={18} /></button></div><ColorField label="Couleur du texte" value={element.color || "#22213a"} onChange={(color) => patch({ color })} /></section>}

      {element.type !== "text" && element.type !== "image" && <section className="inspector-section"><h3>Apparence</h3><ColorField label="Couleur de fond" value={element.fill || "#7950ed"} onChange={(fill) => patch({ fill })} /><ColorField label="Contour" value={element.stroke || "#22213a"} onChange={(stroke) => patch({ stroke, strokeWidth: element.strokeWidth || 2 })} /><NumberField label="Épaisseur du contour" value={element.strokeWidth || 0} min={0} max={40} onChange={(strokeWidth) => patch({ strokeWidth })} />{element.type === "rectangle" && <NumberField label="Coins arrondis" value={element.borderRadius || 0} min={0} max={300} onChange={(borderRadius) => patch({ borderRadius })} />}</section>}

      {element.type === "image" && <section className="inspector-section"><h3>Image</h3><label className="inspector-label">Effet<select value={element.filter || "none"} onChange={(e) => patch({ filter: e.target.value })}><option value="none">Original</option><option value="grayscale(1)">Noir & blanc</option><option value="sepia(1)">Sépia</option><option value="contrast(1.3)">Contraste</option><option value="brightness(1.2)">Plus lumineux</option><option value="saturate(1.6)">Couleurs vives</option></select></label><NumberField label="Coins arrondis" value={element.borderRadius || 0} min={0} max={300} onChange={(borderRadius) => patch({ borderRadius })} /><div className="inspector-toggle-row"><button type="button" className={element.flipX ? "active" : ""} onClick={() => patch({ flipX: !element.flipX })}><FlipHorizontal size={16} /> Horizontal</button><button type="button" className={element.flipY ? "active" : ""} onClick={() => patch({ flipY: !element.flipY })}><FlipVertical size={16} /> Vertical</button></div></section>}

      <section className="inspector-section"><h3>Position & taille</h3><div className="inspector-two-col"><NumberField label="X" value={element.x} onChange={(x) => patch({ x })} /><NumberField label="Y" value={element.y} onChange={(y) => patch({ y })} /><NumberField label="Largeur" value={element.width} min={10} max={Math.max(4000, document.width * 2)} onChange={(width) => patch({ width })} /><NumberField label="Hauteur" value={element.height} min={5} max={Math.max(4000, document.height * 2)} onChange={(height) => patch({ height })} /></div><label className="inspector-label">Rotation <span>{element.rotation || 0}°</span><input type="range" min="-180" max="180" step="1" value={element.rotation || 0} onChange={(e) => patch({ rotation: Number(e.target.value) })} /></label><label className="inspector-label">Opacité <span>{Math.round((element.opacity ?? 1) * 100)} %</span><input type="range" min="0" max="100" step="1" value={Math.round((element.opacity ?? 1) * 100)} onChange={(e) => patch({ opacity: Number(e.target.value) / 100 })} /></label><button type="button" className="inspector-center" onClick={() => patch({ x: Math.round((document.width - element.width) / 2), y: Math.round((document.height - element.height) / 2) })}>Centrer sur la page</button></section>

      <section className="inspector-section"><h3>Calques</h3><div className="inspector-toggle-row"><button type="button" onClick={() => onMoveLayer(element.id, 1)}><ArrowUp size={16} /> Avancer</button><button type="button" onClick={() => onMoveLayer(element.id, -1)}><ArrowDown size={16} /> Reculer</button></div><div className="inspector-toggle-row"><button type="button" className={element.locked ? "active" : ""} onClick={() => patch({ locked: !element.locked })}>{element.locked ? <Lock size={16} /> : <Unlock size={16} />} {element.locked ? "Verrouillé" : "Verrouiller"}</button><button type="button" className={element.hidden ? "active" : ""} onClick={() => patch({ hidden: !element.hidden })}>{element.hidden ? <EyeOff size={16} /> : <Eye size={16} />} {element.hidden ? "Masqué" : "Masquer"}</button></div></section>
      <div className="inspector-bottom-actions"><button type="button" onClick={() => onDuplicate(element.id)}><Copy size={16} /> Dupliquer</button><button type="button" className="danger" onClick={() => onDelete(element.id)}><Trash2 size={16} /> Supprimer</button></div>
    </div> : <div className="inspector-empty"><Layers3 size={31} /><strong>Aucun élément sélectionné</strong><p>Cliquez sur un élément du design pour modifier ses propriétés.</p></div>}
  </aside>;
}
