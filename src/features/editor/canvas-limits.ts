/**
 * Mobile Safari blanks a canvas above 4096px on a side or 16,777,216 pixels.
 * It also blanks OffscreenCanvas.drawImage(ImageBitmap), and a canvas painted
 * with putImageData under a CSS transform. Phone photographs hit those limits.
 * Desktop Chrome does not, which is why the same cutout shows on the web.
 */

export const IOS_MAX_CANVAS_DIMENSION = 4096;
export const IOS_MAX_CANVAS_PIXELS = 16_777_216;
/** Longest side used for the on-screen cutout and the presentation export. */
export const WORKING_PHOTO_EDGE = 2048;
/** The on-device model resizes to 1024. A larger input only spends phone memory. */
export const CUTOUT_EDGE = 1024;

export const PHOTO_READ_ERROR = "The photograph could not be read on this device.";

export type DrawingCanvas = HTMLCanvasElement | OffscreenCanvas;
export type DrawingContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

let htmlCanvasReady: boolean | null = null;

export function fittedCanvasSize(width: number, height: number, maxEdge = WORKING_PHOTO_EDGE) {
  const safeWidth = Math.max(1, Math.round(width));
  const safeHeight = Math.max(1, Math.round(height));
  const edge = Math.max(safeWidth, safeHeight);
  const scale = Math.min(
    1,
    maxEdge / edge,
    IOS_MAX_CANVAS_DIMENSION / edge,
    Math.sqrt(IOS_MAX_CANVAS_PIXELS / (safeWidth * safeHeight)),
  );
  return {
    width: Math.max(1, Math.round(safeWidth * scale)),
    height: Math.max(1, Math.round(safeHeight * scale)),
    scale,
  };
}

export function photoPixelSize(
  bitmap: { width: number; height: number },
  photo?: HTMLImageElement | null,
) {
  if (photo && photo.complete && photo.naturalWidth > 0 && photo.naturalHeight > 0) {
    return { width: photo.naturalWidth, height: photo.naturalHeight };
  }
  return {
    width: Math.max(1, bitmap.width),
    height: Math.max(1, bitmap.height),
  };
}

export function photoSources(bitmap: CanvasImageSource, photo?: CanvasImageSource | null) {
  return photo ? [photo, bitmap] : [bitmap];
}

export function isBlankImageData(image: ImageData) {
  const { data } = image;
  if (data.length < 4) return true;
  const pixels = data.length / 4;
  const stride = Math.max(1, Math.floor(pixels / 48));
  for (let pixel = 0; pixel < pixels; pixel += stride) {
    const offset = pixel * 4;
    if (data[offset + 3] !== 0) return false;
    if (data[offset] !== 0 || data[offset + 1] !== 0 || data[offset + 2] !== 0) return false;
  }
  return true;
}

function htmlCanvasWorks() {
  if (htmlCanvasReady !== null) return htmlCanvasReady;
  htmlCanvasReady = false;
  if (typeof document === "undefined") return false;
  try {
    const probe = document.createElement("canvas");
    probe.width = 1;
    probe.height = 1;
    const context = probe.getContext("2d");
    if (!context) return false;
    context.fillStyle = "#ff0000";
    context.fillRect(0, 0, 1, 1);
    const pixel = context.getImageData(0, 0, 1, 1).data;
    htmlCanvasReady = pixel[0] === 255 && pixel[3] === 255;
  } catch {
    htmlCanvasReady = false;
  }
  return htmlCanvasReady;
}

export function createDrawingCanvas(width: number, height: number) {
  const safeWidth = Math.max(1, Math.round(width));
  const safeHeight = Math.max(1, Math.round(height));
  if (htmlCanvasWorks()) {
    const canvas = document.createElement("canvas");
    canvas.width = safeWidth;
    canvas.height = safeHeight;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (context) return { canvas, context };
  }
  const canvas = new OffscreenCanvas(safeWidth, safeHeight);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error(PHOTO_READ_ERROR);
  return { canvas, context };
}

export function drawPhoto(sources: CanvasImageSource[], width: number, height: number) {
  let attemptWidth = Math.max(1, Math.round(width));
  let attemptHeight = Math.max(1, Math.round(height));
  while (attemptWidth >= 1 && attemptHeight >= 1) {
    const { canvas, context } = createDrawingCanvas(attemptWidth, attemptHeight);
    for (const source of sources) {
      context.clearRect(0, 0, attemptWidth, attemptHeight);
      try {
        context.drawImage(source, 0, 0, attemptWidth, attemptHeight);
        const image = context.getImageData(0, 0, attemptWidth, attemptHeight);
        if (!isBlankImageData(image)) return { canvas, context, image };
      } catch {
        // A tainted or unreadable source is skipped. The bitmap is the next source.
      }
    }
    if (attemptWidth <= 64 || attemptHeight <= 64) break;
    attemptWidth = Math.max(1, Math.round(attemptWidth / 2));
    attemptHeight = Math.max(1, Math.round(attemptHeight / 2));
  }
  throw new Error(PHOTO_READ_ERROR);
}

export function scaleMaskNearest(mask: ImageData, width: number, height: number) {
  if (mask.width === width && mask.height === height) return mask;
  const next = new ImageData(width, height);
  for (let y = 0; y < height; y += 1) {
    const sourceY = Math.min(mask.height - 1, Math.floor((y * mask.height) / height));
    for (let x = 0; x < width; x += 1) {
      const sourceX = Math.min(mask.width - 1, Math.floor((x * mask.width) / width));
      const value = mask.data[(sourceY * mask.width + sourceX) * 4] ?? 0;
      const offset = (y * width + x) * 4;
      next.data[offset] = value;
      next.data[offset + 1] = value;
      next.data[offset + 2] = value;
      next.data[offset + 3] = 255;
    }
  }
  return next;
}

/**
 * iOS encodes a blank JPEG from an off-document canvas. Attach it, then encode.
 */
export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: "image/jpeg" | "image/png" = "image/jpeg",
  quality = 0.92,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    if (typeof canvas.toBlob !== "function") {
      resolve(null);
      return;
    }
    const attached = canvas.isConnected;
    if (!attached && document.body) {
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = `position:fixed;left:-10000px;top:0;width:${canvas.width}px;height:${canvas.height}px;pointer-events:none`;
      document.body.append(canvas);
    }
    const encode = () => {
      canvas.toBlob((blob) => {
        if (!attached) canvas.remove();
        resolve(blob);
      }, mimeType, quality);
    };
    if (!attached && typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => requestAnimationFrame(encode));
    } else {
      encode();
    }
  });
}
