import { describe, expect, it } from "vitest";
import { renderBackgroundRemoval } from "@/features/editor/background-renderer";
import {
  IOS_MAX_CANVAS_DIMENSION,
  IOS_MAX_CANVAS_PIXELS,
  WORKING_PHOTO_EDGE,
  fittedCanvasSize,
  isBlankImageData,
} from "@/features/editor/canvas-limits";

class TestImageData {
  readonly data: Uint8ClampedArray;
  readonly width: number;
  readonly height: number;
  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = new Uint8ClampedArray(width * height * 4);
  }
}

type TestCanvas = {
  width: number;
  height: number;
  buffer: Uint8ClampedArray;
  getContext: () => {
    fillStyle: string;
    clearRect: (x: number, y: number, w: number, h: number) => void;
    fillRect: (x: number, y: number, w: number, h: number) => void;
    drawImage: (source: TestCanvas, dx: number, dy: number, dw: number, dh: number) => void;
    getImageData: (x: number, y: number, w: number, h: number) => TestImageData;
  };
};

function createTestCanvas(width: number, height: number): TestCanvas {
  const buffer = new Uint8ClampedArray(width * height * 4);
  const canvas: TestCanvas = {
    width,
    height,
    buffer,
    getContext() {
      let fillStyle = "#000000";
      return {
        get fillStyle() {
          return fillStyle;
        },
        set fillStyle(value: string) {
          fillStyle = value;
        },
        clearRect(x: number, y: number, w: number, h: number) {
          fillBuffer(canvas, x, y, w, h, [0, 0, 0, 0]);
        },
        fillRect(x: number, y: number, w: number, h: number) {
          const clean = fillStyle.replace("#", "");
          fillBuffer(canvas, x, y, w, h, [
            Number.parseInt(clean.slice(0, 2), 16),
            Number.parseInt(clean.slice(2, 4), 16),
            Number.parseInt(clean.slice(4, 6), 16),
            255,
          ]);
        },
        drawImage(source: TestCanvas, dx: number, dy: number, dw: number, dh: number) {
          for (let y = 0; y < dh; y += 1) {
            const sourceY = Math.min(source.height - 1, Math.floor((y * source.height) / dh));
            for (let x = 0; x < dw; x += 1) {
              const sourceX = Math.min(source.width - 1, Math.floor((x * source.width) / dw));
              const from = (sourceY * source.width + sourceX) * 4;
              const to = ((dy + y) * canvas.width + (dx + x)) * 4;
              canvas.buffer[to] = source.buffer[from] ?? 0;
              canvas.buffer[to + 1] = source.buffer[from + 1] ?? 0;
              canvas.buffer[to + 2] = source.buffer[from + 2] ?? 0;
              canvas.buffer[to + 3] = source.buffer[from + 3] ?? 0;
            }
          }
        },
        getImageData(_x: number, _y: number, w: number, h: number) {
          const image = new TestImageData(w, h);
          image.data.set(canvas.buffer.subarray(0, w * h * 4));
          return image;
        },
      };
    },
  };
  return canvas;
}

function fillBuffer(
  canvas: { width: number; height: number; buffer: Uint8ClampedArray },
  x: number,
  y: number,
  w: number,
  h: number,
  rgba: number[],
) {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(canvas.width, x + w);
  const y1 = Math.min(canvas.height, y + h);
  for (let row = y0; row < y1; row += 1) {
    for (let column = x0; column < x1; column += 1) {
      const offset = (row * canvas.width + column) * 4;
      canvas.buffer[offset] = rgba[0] ?? 0;
      canvas.buffer[offset + 1] = rgba[1] ?? 0;
      canvas.buffer[offset + 2] = rgba[2] ?? 0;
      canvas.buffer[offset + 3] = rgba[3] ?? 0;
    }
  }
}

globalThis.ImageData = TestImageData as unknown as typeof ImageData;
globalThis.OffscreenCanvas = createTestCanvas as unknown as typeof OffscreenCanvas;

function paint(width: number, height: number, color: string) {
  const canvas = createTestCanvas(width, height);
  const context = canvas.getContext();
  context.fillStyle = color;
  context.fillRect(0, 0, width, height);
  return canvas;
}

function maskOf(width: number, height: number, fill: (x: number, y: number) => number) {
  const mask = new ImageData(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const value = fill(x, y);
      const offset = (y * width + x) * 4;
      mask.data[offset] = value;
      mask.data[offset + 1] = value;
      mask.data[offset + 2] = value;
      mask.data[offset + 3] = 255;
    }
  }
  return mask;
}

describe("mobile canvas limits", () => {
  it("fits a phone photograph inside the size Safari can paint", () => {
    const fitted = fittedCanvasSize(4032, 3024);
    expect(fitted.width).toBeLessThanOrEqual(WORKING_PHOTO_EDGE);
    expect(fitted.height).toBeLessThanOrEqual(WORKING_PHOTO_EDGE);
    expect(Math.max(fitted.width, fitted.height)).toBe(WORKING_PHOTO_EDGE);
    expect(fitted.width).toBeLessThanOrEqual(IOS_MAX_CANVAS_DIMENSION);
    expect(fitted.height).toBeLessThanOrEqual(IOS_MAX_CANVAS_DIMENSION);
    expect(fitted.width * fitted.height).toBeLessThanOrEqual(IOS_MAX_CANVAS_PIXELS);
  });

  it("leaves a small photograph at its original size", () => {
    expect(fittedCanvasSize(800, 600)).toEqual({ width: 800, height: 600, scale: 1 });
  });

  it("treats a fully transparent buffer as a failed read", () => {
    expect(isBlankImageData(new ImageData(4, 4))).toBe(true);
    const painted = new ImageData(4, 4);
    painted.data[3] = 255;
    expect(isBlankImageData(painted)).toBe(false);
  });

  it("keeps the subject when a large photograph is reduced for a phone canvas", () => {
    const width = 2200;
    const height = 600;
    const source = paint(width, height, "#ff0000");
    const mask = maskOf(width, height, (x) => (x < width / 2 ? 255 : 0));
    const result = renderBackgroundRemoval({
      source: source as unknown as CanvasImageSource & { width: number; height: number },
      mask,
      replacementColor: "#ffffff",
      threshold: 0.5,
      feather: 0,
    });

    expect(result.width).toBeLessThanOrEqual(WORKING_PHOTO_EDGE);
    expect(result.height).toBeLessThanOrEqual(WORKING_PHOTO_EDGE);
    expect(result.width * result.height).toBeLessThanOrEqual(IOS_MAX_CANVAS_PIXELS);

    const subject = Math.floor(result.width * 0.25);
    const background = Math.floor(result.width * 0.75);
    const subjectOffset = subject * 4;
    const backgroundOffset = background * 4;
    expect(result.imageData.data[subjectOffset]).toBeGreaterThan(200);
    expect(result.imageData.data[backgroundOffset]).toBe(255);
    expect(result.imageData.data[backgroundOffset + 1]).toBe(255);
    expect(result.imageData.data[backgroundOffset + 2]).toBe(255);
  });
});
