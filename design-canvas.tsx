"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent, RefObject } from "react";
import type { DesignDocument, DesignElement } from "@/lib/designs";

export function elementLabel(element: DesignElement) {
  if (element.type === "text") return element.text?.replace(/\n/g, " ").slice(0, 30) || "Texte";
  if (element.type === "image") return "Image";
  const names: Record<string, string> = { rectangle: "Rectangle", ellipse: "Cercle", triangle: "Triangle", star: "Étoile", line: "Ligne" };
  return names[element.type] || "Élément";
}

function getElementStyle(element: DesignElement, selected: boolean): CSSProperties {
  const isText = element.type === "text";
  return {
    position: "absolute",
    left: element.x,
    top: element.y,
    width: element.width,
    height: element.height,
    transform: `rotate(${element.rotation || 0}deg) scaleX(${element.flipX ? -1 : 1}) scaleY(${element.flipY ? -1 : 1})`,
    transformOrigin: "center center",
    opacity: element.opacity ?? 1,
    boxSizing: "border-box",
    cursor: element.locked ? "not-allowed" : "move",
    outline: selected ? "2px solid #7950ed" : undefined,
    outlineOffset: selected ? 3 : undefined,
    color: element.color || "#22213a",
    backgroundColor: isText || element.type === "image" ? undefined : (element.fill || "#7950ed"),
    border: !isText && element.type !== "image" && element.strokeWidth ? `${element.strokeWidth}px solid ${element.stroke || "#1e1c30"}` : undefined,
    borderRadius: element.type === "ellipse" ? "50%" : element.type === "rectangle" || element.type === "image" ? (element.borderRadius || 0) : undefined,
    clipPath: element.type === "triangle" ? "polygon(50% 0%, 100% 100%, 0% 100%)" : element.type === "star" ? "polygon(50% 0%, 62% 34%, 98% 35%, 70% 57%, 79% 91%, 50% 71%, 21% 91%, 30% 57%, 2% 35%, 38% 34%)" : undefined,
    fontFamily: !element.fontFamily || element.fontFamily === "DM Sans" ? "'DM Sans Variable', sans-serif" : element.fontFamily,
    fontSize: element.fontSize || 40,
    fontWeight: element.fontWeight || 500,
    fontStyle: element.fontStyle || "normal",
    textAlign: element.textAlign || "left",
    lineHeight: element.lineHeight || 1.15,
    letterSpacing: element.letterSpacing || 0,
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
    userSelect: "none",
    textShadow: element.shadow && isText ? "0 4px 18px rgba(0,0,0,.24)" : undefined,
    overflow: element.type === "image" ? "hidden" : undefined,
    filter: element.type === "image" ? element.filter : undefined,
  };
}

export type CanvasSurfaceProps = {
  document: DesignDocument;
  selectedId?: string | null;
  editingId?: string | null;
  exporting?: boolean;
  interactive?: boolean;
  canvasRef?: RefObject<HTMLDivElement | null>;
  onCanvasPointerDown?: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onElementPointerDown?: (event: ReactPointerEvent<HTMLDivElement>, element: DesignElement) => void;
  onResizePointerDown?: (event: ReactPointerEvent<HTMLDivElement>, element: DesignElement) => void;
  onElementDoubleClick?: (element: DesignElement) => void;
  onTextCommit?: (element: DesignElement, text: string) => void;
};

export function CanvasSurface({ document, selectedId, editingId, exporting, interactive, canvasRef, onCanvasPointerDown, onElementPointerDown, onResizePointerDown, onElementDoubleClick, onTextCommit }: CanvasSurfaceProps) {
  const backgroundStyle: CSSProperties = {
    width: document.width,
    height: document.height,
    position: "relative",
    overflow: "hidden",
    backgroundColor: document.background.color || "#ffffff",
    backgroundImage: document.background.image ? `url("${document.background.image}")` : document.background.gradient,
    backgroundSize: "cover",
    backgroundPosition: "center center",
    flexShrink: 0,
  };

  return (
    <div ref={canvasRef} style={backgroundStyle} onPointerDown={onCanvasPointerDown} className="design-surface">
      {document.elements.map((element) => {
        if (element.hidden) return null;
        const isEditing = interactive && editingId === element.id && element.type === "text";
        const isSelected = !!interactive && !exporting && selectedId === element.id;
        return (
          <div
            key={element.id}
            data-element-id={element.id}
            style={getElementStyle(element, isSelected)}
            onPointerDown={interactive ? (event) => {
              if (isEditing) { event.stopPropagation(); return; }
              onElementPointerDown?.(event, element);
            } : undefined}
            onDoubleClick={interactive ? (event) => { event.stopPropagation(); onElementDoubleClick?.(element); } : undefined}
          >
            {element.type === "image" && element.src ? (
              // A regular image is needed so uploaded data URLs can be captured during export.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={element.src} alt="" draggable={false} style={{ display: "block", width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }} />
            ) : null}
            {element.type === "text" ? (
              isEditing ? (
                <div
                  contentEditable
                  suppressContentEditableWarning
                  autoFocus
                  onPointerDown={(event) => event.stopPropagation()}
                  onKeyDown={(event) => { event.stopPropagation(); if (event.key === "Escape" || (event.key === "Enter" && (event.metaKey || event.ctrlKey))) event.currentTarget.blur(); }}
                  onBlur={(event) => onTextCommit?.(element, event.currentTarget.innerText)}
                  style={{ width: "100%", minHeight: "100%", outline: "none", cursor: "text", userSelect: "text", whiteSpace: "pre-wrap" }}
                >{element.text}</div>
              ) : element.text
            ) : null}
            {isSelected && !element.locked && !isEditing ? (
              <div
                data-export-ignore="true"
                className="canvas-resize-handle"
                onPointerDown={(event) => { event.stopPropagation(); onResizePointerDown?.(event, element); }}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function DesignPreview({ document, className = "" }: { document: DesignDocument; className?: string }) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!wrapperRef.current) return;
    const observer = new ResizeObserver((entries) => {
      setWidth(entries[0]?.contentRect.width || 0);
    });
    observer.observe(wrapperRef.current);
    setWidth(wrapperRef.current.clientWidth);
    return () => observer.disconnect();
  }, []);

  const scale = width / document.width;
  return (
    <div ref={wrapperRef} className={`design-preview ${className}`} style={{ width: "100%", aspectRatio: `${document.width} / ${document.height}`, overflow: "hidden", position: "relative", background: document.background.color, pointerEvents: "none" }}>
      {width > 0 ? (
        <div style={{ width: document.width, height: document.height, transform: `scale(${scale})`, transformOrigin: "top left" }}>
          <CanvasSurface document={document} />
        </div>
      ) : null}
    </div>
  );
}
