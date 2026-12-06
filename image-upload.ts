// Client-side image preparation: uploads are embedded in the design document, so they are
// resized and re-encoded to keep saved designs well below Vercel's 4.5 MB request limit.

const MAX_SIDE = 1600;
const MAX_RASTER_INPUT_BYTES = 20 * 1024 * 1024;
const MAX_GIF_SVG_BYTES = 2 * 1024 * 1024;
const MAX_RESULT_CHARS = 2_500_000;
const SMALL_ENOUGH_CHARS = 700_000;

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Impossible de lire ce fichier."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Impossible de lire cette image (format non pris en charge)."));
    image.src = src;
  });
}

export async function prepareImageUpload(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Ce fichier n’est pas une image.");
  const keepOriginal = file.type === "image/svg+xml" || file.type === "image/gif";
  if (keepOriginal && file.size > MAX_GIF_SVG_BYTES) throw new Error("Les fichiers GIF et SVG doivent peser moins de 2 Mo.");
  if (!keepOriginal && file.size > MAX_RASTER_INPUT_BYTES) throw new Error("Cette image dépasse 20 Mo. Choisissez une image plus légère.");

  const original = await readAsDataUrl(file);
  if (keepOriginal) return original;

  const image = await loadImage(original);
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  if (!width || !height) return original;

  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  if (scale === 1 && original.length <= SMALL_ENOUGH_CHARS) return original;

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) return original;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  // WebP keeps transparency; browsers without WebP encoding fall back to PNG.
  let optimized = canvas.toDataURL(file.type === "image/jpeg" ? "image/jpeg" : "image/webp", 0.85);
  if (optimized.length > MAX_RESULT_CHARS) {
    context.globalCompositeOperation = "destination-over";
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    optimized = canvas.toDataURL("image/jpeg", 0.8);
  }

  const best = optimized.length < original.length ? optimized : original;
  if (best.length > MAX_RESULT_CHARS) throw new Error("Cette image reste trop lourde après compression. Essayez une image plus légère.");
  return best;
}
