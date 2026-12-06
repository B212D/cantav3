export type ElementType = "text" | "rectangle" | "ellipse" | "triangle" | "star" | "line" | "image";

export type DesignElement = {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  fill?: string;
  text?: string;
  color?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: number;
  fontStyle?: "normal" | "italic";
  textAlign?: "left" | "center" | "right";
  lineHeight?: number;
  letterSpacing?: number;
  src?: string;
  borderRadius?: number;
  stroke?: string;
  strokeWidth?: number;
  shadow?: boolean;
  locked?: boolean;
  hidden?: boolean;
  flipX?: boolean;
  flipY?: boolean;
  filter?: string;
};

export type DesignDocument = {
  width: number;
  height: number;
  background: { color: string; image?: string; gradient?: string };
  elements: DesignElement[];
};

export type DesignTemplate = {
  id: string;
  title: string;
  category: "QSL" | "Réseaux sociaux" | "Affiches" | "Présentations" | "Cartes";
  description: string;
  document: DesignDocument;
  badge?: string;
};

export type Project = {
  id: string;
  workspaceId: string;
  title: string;
  category: string;
  document: DesignDocument;
  createdAt: string;
  updatedAt: string;
};

export const formatPresets = [
  { id: "qsl", label: "Carte QSL", subtitle: "900 × 540 px", width: 900, height: 540, category: "QSL", icon: "radio", color: "#eee9ff" },
  { id: "instagram", label: "Publication Instagram", subtitle: "1080 × 1080 px", width: 1080, height: 1080, category: "Réseaux sociaux", icon: "instagram", color: "#ffebee" },
  { id: "presentation", label: "Présentation", subtitle: "1280 × 720 px", width: 1280, height: 720, category: "Présentations", icon: "presentation", color: "#e6f2ff" },
  { id: "poster", label: "Affiche", subtitle: "800 × 1120 px", width: 800, height: 1120, category: "Affiches", icon: "poster", color: "#fff1e4" },
  { id: "logo", label: "Logo", subtitle: "800 × 800 px", width: 800, height: 800, category: "Cartes", icon: "logo", color: "#e5f8ed" },
  { id: "story", label: "Story", subtitle: "1080 × 1920 px", width: 1080, height: 1920, category: "Réseaux sociaux", icon: "story", color: "#f4eaff" },
  { id: "business", label: "Carte de visite", subtitle: "900 × 500 px", width: 900, height: 500, category: "Cartes", icon: "business", color: "#eaf4f4" },
  { id: "youtube", label: "Miniature vidéo", subtitle: "1280 × 720 px", width: 1280, height: 720, category: "Réseaux sociaux", icon: "video", color: "#fff0ed" },
] as const;

export const photoLibrary = [
  { src: "/images/ocean-sunset.jpg", title: "Coucher de soleil", category: "Nature" },
  { src: "/images/mountain-lake.jpg", title: "Lac de montagne", category: "Nature" },
  { src: "/images/desert-dunes.jpg", title: "Dunes dorées", category: "Voyage" },
  { src: "/images/starry-night.jpg", title: "Ciel étoilé", category: "Nature" },
  { src: "/images/pink-flower.jpg", title: "Fleur rose", category: "Fleurs" },
  { src: "/images/architecture.jpg", title: "Architecture", category: "Architecture" },
  { src: "/images/abstract-blue.jpg", title: "Abstrait bleu", category: "Abstrait" },
  { src: "/images/coast.jpg", title: "Côte sauvage", category: "Voyage" },
];

export const colorPalette = ["#ffffff", "#17172b", "#6c3bf2", "#a789ff", "#ee6954", "#ffb86b", "#f5dfb4", "#305a63", "#9fc6b8", "#f4cbd4", "#d7dff8", "#000000"];
export const gradientPalette = [
  "linear-gradient(135deg, #7461ef 0%, #a16bf6 52%, #f0a6d1 100%)",
  "linear-gradient(135deg, #102743 0%, #345a87 52%, #96b6ce 100%)",
  "linear-gradient(135deg, #f9a65d 0%, #ef756f 52%, #d868a5 100%)",
  "linear-gradient(135deg, #133c34 0%, #397c68 55%, #b6d0a6 100%)",
  "linear-gradient(135deg, #f8e9d3 0%, #edc8b3 52%, #d9b7dc 100%)",
  "linear-gradient(135deg, #202044 0%, #6c41bd 55%, #c96ea9 100%)",
];

export function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const text = (id: string, value: string, x: number, y: number, width: number, height: number, size: number, color: string, weight = 600, extras: Partial<DesignElement> = {}): DesignElement => ({
  id, type: "text", text: value, x, y, width, height, rotation: 0, opacity: 1, fontSize: size,
  fontFamily: "DM Sans", fontWeight: weight, fontStyle: "normal", textAlign: "left", lineHeight: 1.1,
  letterSpacing: 0, color, ...extras,
});

const rect = (id: string, x: number, y: number, width: number, height: number, fill: string, extras: Partial<DesignElement> = {}): DesignElement => ({
  id, type: "rectangle", x, y, width, height, rotation: 0, opacity: 1, fill, borderRadius: 0, ...extras,
});

const ellipse = (id: string, x: number, y: number, width: number, height: number, fill: string, extras: Partial<DesignElement> = {}): DesignElement => ({
  id, type: "ellipse", x, y, width, height, rotation: 0, opacity: 1, fill, ...extras,
});

const image = (id: string, src: string, x: number, y: number, width: number, height: number, extras: Partial<DesignElement> = {}): DesignElement => ({
  id, type: "image", src, x, y, width, height, rotation: 0, opacity: 1, ...extras,
});

export const templates: DesignTemplate[] = [
  {
    id: "qsl-horizon", title: "Horizon infini", category: "QSL", description: "Carte QSL au coucher du soleil", badge: "Populaire",
    document: { width: 900, height: 540, background: { color: "#183147", image: "/images/ocean-sunset.jpg" }, elements: [
      rect("h1", 0, 0, 900, 540, "rgba(8, 19, 39, 0.33)"),
      rect("h2", 50, 52, 54, 5, "#f6cd8a"),
      text("h3", "QSL CARD  /  RADIO COMMUNICATION", 50, 75, 630, 30, 17, "#ffffff", 700, { letterSpacing: 3 }),
      text("h4", "14SD006", 44, 177, 820, 119, 112, "#ffffff", 800, { letterSpacing: -5, shadow: true }),
      text("h5", "THE WORLD IS JUST A FREQUENCY AWAY", 52, 305, 790, 48, 23, "#ffffff", 500, { letterSpacing: 3 }),
      rect("h6", 0, 429, 900, 111, "rgba(10, 24, 39, 0.78)"),
      text("h7", "FROM", 52, 450, 130, 22, 13, "#e3b779", 700, { letterSpacing: 2 }),
      text("h8", "BRUNO · FRANCE", 52, 478, 280, 34, 22, "#ffffff", 700),
      text("h9", "SIGNAL", 391, 450, 120, 22, 13, "#e3b779", 700, { letterSpacing: 2 }),
      text("h10", "59 / 59", 391, 478, 145, 34, 22, "#ffffff", 700),
      text("h11", "73 & GOOD DX", 674, 474, 190, 35, 18, "#ffffff", 700, { textAlign: "right", letterSpacing: 1 }),
    ] },
  },
  {
    id: "qsl-cosmos", title: "Cosmos radio", category: "QSL", description: "Un contact sous les étoiles", badge: "Nouveau",
    document: { width: 900, height: 540, background: { color: "#0b132c", image: "/images/starry-night.jpg" }, elements: [
      rect("c1", 0, 0, 900, 540, "rgba(6, 9, 30, .42)"),
      rect("c2", 45, 42, 810, 456, "transparent", { stroke: "rgba(255,255,255,.75)", strokeWidth: 2 }),
      text("c3", "E X P L O R E   T H E   F R E Q U E N C Y", 78, 78, 740, 30, 15, "#d5c9ff", 700, { textAlign: "center" }),
      text("c4", "ON AIR", 55, 156, 790, 130, 120, "#ffffff", 800, { textAlign: "center", letterSpacing: -4, shadow: true }),
      rect("c5", 354, 307, 192, 3, "#c7a7fa"),
      text("c6", "14SD006  ·  BRUNO", 100, 338, 700, 54, 36, "#ffffff", 700, { textAlign: "center", letterSpacing: 5 }),
      text("c7", "QSL CONFIRMATION  /  73 GOOD DX", 170, 446, 560, 30, 15, "#ffffff", 600, { textAlign: "center", letterSpacing: 2 }),
    ] },
  },
  {
    id: "qsl-nature", title: "Évasion nature", category: "QSL", description: "Une carte inspirée des grands espaces",
    document: { width: 900, height: 540, background: { color: "#3b605c", image: "/images/mountain-lake.jpg" }, elements: [
      rect("n1", 0, 0, 900, 540, "rgba(8, 30, 35, .22)"),
      rect("n2", 0, 365, 900, 175, "rgba(10, 38, 42, .83)"),
      text("n3", "GREETINGS FROM THE GREAT OUTDOORS", 54, 48, 750, 38, 18, "#ffffff", 700, { letterSpacing: 2 }),
      text("n4", "CQ CQ", 50, 172, 760, 128, 116, "#ffffff", 800, { letterSpacing: -4, shadow: true }),
      text("n5", "CONNECTED BY THE AIRWAVES", 55, 388, 680, 44, 29, "#ffffff", 700, { letterSpacing: 1 }),
      text("n6", "14SD006  /  BRUNO  /  73 GOOD DX", 57, 457, 700, 36, 19, "#d1e8d7", 600, { letterSpacing: 2 }),
    ] },
  },
  {
    id: "qsl-minimal", title: "Fréquence libre", category: "QSL", description: "Minimaliste, graphique et moderne",
    document: { width: 900, height: 540, background: { color: "#f5f0e8" }, elements: [
      ellipse("m1", 540, -160, 510, 510, "#ff6f4a"),
      ellipse("m2", 620, -70, 345, 345, "#f8ba82"),
      rect("m3", 58, 58, 65, 6, "#e85c44"),
      text("m4", "QSL / 001", 58, 84, 390, 35, 17, "#25324a", 700, { letterSpacing: 3 }),
      text("m5", "ON\nAIR.", 53, 154, 540, 250, 112, "#1e2942", 800, { lineHeight: .9, letterSpacing: -6 }),
      rect("m6", 58, 437, 784, 2, "#27314a"),
      text("m7", "14SD006  ·  BRUNO", 58, 456, 410, 40, 21, "#1e2942", 700, { letterSpacing: 1 }),
      text("m8", "73 GOOD DX  ↗", 594, 456, 246, 40, 19, "#1e2942", 700, { textAlign: "right" }),
    ] },
  },
  {
    id: "social-bloom", title: "Fleurir chaque jour", category: "Réseaux sociaux", description: "Publication douce et florale",
    document: { width: 1080, height: 1080, background: { color: "#f8e9e4" }, elements: [
      image("b1", "/images/pink-flower.jpg", 530, 0, 550, 1080),
      rect("b2", 0, 0, 530, 1080, "#f8e9e4"),
      text("b3", "SLOW LIVING  /  2026", 78, 75, 430, 40, 19, "#a36c63", 700, { letterSpacing: 3 }),
      text("b4", "make room\nto bloom.", 72, 315, 510, 300, 84, "#583f42", 700, { fontFamily: "Georgia", lineHeight: 1.1, letterSpacing: -3 }),
      rect("b5", 80, 724, 80, 5, "#c98b85"),
      text("b6", "The little moments make the most beautiful stories.", 79, 766, 390, 130, 30, "#795e5e", 400, { lineHeight: 1.4 }),
      text("b7", "STUDIO QSL", 79, 990, 350, 35, 19, "#795e5e", 700, { letterSpacing: 4 }),
    ] },
  },
  {
    id: "social-create", title: "Esprit créatif", category: "Réseaux sociaux", description: "Un post moderne et vibrant",
    document: { width: 1080, height: 1080, background: { color: "#282355" }, elements: [
      image("s1", "/images/abstract-blue.jpg", 430, 0, 650, 1080),
      rect("s2", 0, 0, 600, 1080, "rgba(34, 27, 76, .82)"),
      text("s3", "YOUR CREATIVE SPACE", 65, 72, 740, 40, 21, "#ffffff", 700, { letterSpacing: 4 }),
      text("s4", "IDEAS\nIN FULL\nCOLOR.", 57, 278, 850, 440, 105, "#ffffff", 800, { lineHeight: 1.01, letterSpacing: -4, shadow: true }),
      rect("s5", 65, 804, 92, 7, "#f2afd8"),
      text("s6", "CREATE WHAT MOVES YOU  →", 65, 853, 770, 60, 28, "#ffffff", 700, { letterSpacing: 2 }),
    ] },
  },
  {
    id: "poster-desert", title: "Échappée solaire", category: "Affiches", description: "Affiche de voyage éditoriale",
    document: { width: 800, height: 1120, background: { color: "#e7c18d" }, elements: [
      image("d1", "/images/desert-dunes.jpg", 0, 0, 800, 785),
      rect("d2", 0, 0, 800, 785, "rgba(35, 25, 13, .17)"),
      text("d3", "GO SOMEWHERE\nNEW.", 55, 65, 690, 210, 75, "#ffffff", 800, { lineHeight: 1.04, letterSpacing: -3, shadow: true }),
      rect("d4", 0, 785, 800, 335, "#f3e7d3"),
      text("d5", "THE OPEN ROAD", 52, 830, 700, 91, 59, "#2a302a", 800, { letterSpacing: -2 }),
      text("d6", "A COLLECTION OF PLACES WORTH GETTING LOST IN", 55, 940, 650, 77, 25, "#6b6a5d", 500, { lineHeight: 1.35, letterSpacing: 1 }),
      text("d7", "EXPLORE MORE  ↗", 55, 1055, 450, 32, 21, "#2a302a", 700, { letterSpacing: 2 }),
    ] },
  },
  {
    id: "poster-architecture", title: "Formes & espaces", category: "Affiches", description: "Affiche d'architecture contemporaine",
    document: { width: 800, height: 1120, background: { color: "#f1f0eb" }, elements: [
      image("a1", "/images/architecture.jpg", 40, 40, 720, 650),
      text("a2", "FORM\nFOLLOWS\nFEELING.", 42, 726, 710, 252, 70, "#202c40", 800, { lineHeight: 1.06, letterSpacing: -3 }),
      rect("a3", 42, 1019, 716, 2, "#202c40"),
      text("a4", "STUDIO / 2026", 42, 1043, 350, 30, 19, "#202c40", 700, { letterSpacing: 3 }),
      text("a5", "VOL. 01", 589, 1043, 169, 30, 19, "#202c40", 700, { textAlign: "right", letterSpacing: 2 }),
    ] },
  },
  {
    id: "presentation-ideas", title: "Les idées prennent vie", category: "Présentations", description: "Page de couverture pour présentation",
    document: { width: 1280, height: 720, background: { color: "#452b93", gradient: "linear-gradient(125deg, #291e67, #6542bb 60%, #a46cef)" }, elements: [
      ellipse("p1", 790, -140, 660, 660, "rgba(244, 195, 238, .17)"),
      ellipse("p2", 870, -65, 500, 500, "rgba(255, 255, 255, .13)"),
      ellipse("p3", 960, 90, 270, 270, "#e4c2f4"),
      text("p4", "THE CREATIVE STUDIO / 2026", 75, 70, 770, 48, 21, "#e4d6ff", 700, { letterSpacing: 3 }),
      text("p5", "MAKE\nIT HAPPEN.", 67, 218, 880, 260, 112, "#ffffff", 800, { lineHeight: 1, letterSpacing: -5 }),
      rect("p6", 74, 586, 92, 6, "#d9b8fa"),
      text("p7", "YOUR NEXT BIG IDEA STARTS HERE", 74, 615, 780, 43, 25, "#ffffff", 500, { letterSpacing: 2 }),
    ] },
  },
  {
    id: "business-night", title: "Signature moderne", category: "Cartes", description: "Carte de visite élégante",
    document: { width: 900, height: 500, background: { color: "#172938" }, elements: [
      ellipse("v1", 565, -185, 540, 540, "#234555"),
      ellipse("v2", 686, -120, 350, 350, "#347b86"),
      text("v3", "✳", 57, 48, 100, 100, 70, "#c7ded1", 500),
      text("v4", "BRUNO", 56, 220, 620, 100, 90, "#ffffff", 800, { letterSpacing: -3 }),
      text("v5", "14SD006  /  CREATIVE RADIO", 61, 329, 720, 48, 25, "#c7ded1", 600, { letterSpacing: 3 }),
      text("v6", "bruno312design@gmail.com", 60, 446, 650, 29, 20, "#ffffff", 500),
    ] },
  },
];

export function createBlankDocument(width: number, height: number): DesignDocument {
  return { width, height, background: { color: "#ffffff" }, elements: [] };
}

export function cloneDocument(document: DesignDocument): DesignDocument {
  return {
    ...document,
    background: { ...document.background },
    elements: document.elements.map((element) => ({ ...element, id: makeId() })),
  };
}

export function newElement(type: ElementType, document: DesignDocument, overrides: Partial<DesignElement> = {}): DesignElement {
  const centerX = Math.round(document.width / 2);
  const centerY = Math.round(document.height / 2);
  const base: DesignElement = {
    id: makeId(), type, x: centerX - 120, y: centerY - 60, width: 240, height: 120,
    rotation: 0, opacity: 1, fill: "#8057ed", color: "#22213a", fontSize: 48,
    fontFamily: "DM Sans", fontWeight: 700, fontStyle: "normal", textAlign: "left", lineHeight: 1.15,
    letterSpacing: 0, borderRadius: 0,
  };
  if (type === "text") Object.assign(base, { text: "Votre texte", width: 460, height: 90, x: centerX - 230, y: centerY - 45 });
  if (type === "ellipse" || type === "star" || type === "triangle") Object.assign(base, { width: 180, height: 180, x: centerX - 90, y: centerY - 90 });
  if (type === "line") Object.assign(base, { width: 280, height: 5, x: centerX - 140, y: centerY, fill: "#25243b" });
  if (type === "image") Object.assign(base, { width: 360, height: 260, x: centerX - 180, y: centerY - 130, src: "/images/ocean-sunset.jpg" });
  return { ...base, ...overrides };
}
