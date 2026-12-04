/**
 * On-device Transformers.js cutout.
 * The photograph stays in this browser. Only model weights are downloaded.
 */

import { CUTOUT_EDGE, drawPhoto, fittedCanvasSize, photoPixelSize, photoSources } from "../canvas-limits";
import {
  CUTOUT_DOWNLOAD_MB,
  foregroundMask,
  openCutoutSession,
  type CutoutModelId,
  type CutoutSession,
} from "./cutout-model";
import type { SegmentationAdapter, SegmentationResult } from "./types";

export class TransformersSegmentationAdapter implements SegmentationAdapter {
  readonly name = "On-device cutout";
  readonly description = "Removes the background on this device. The photograph is not uploaded.";
  readonly downloadSizeMb = CUTOUT_DOWNLOAD_MB;

  private session: CutoutSession | null = null;

  constructor(readonly id: CutoutModelId) {}

  async isAvailable(): Promise<boolean> {
    return typeof window !== "undefined" && "OffscreenCanvas" in window && "WebAssembly" in window;
  }

  async loadModel(onProgress?: (progress: number) => void): Promise<void> {
    this.session?.dispose();
    this.session = await openCutoutSession(this.id, onProgress);
  }

  isLoaded(): boolean {
    return this.session != null;
  }

  unloadModel(): void {
    this.session?.dispose();
    this.session = null;
  }

  async segment(
    image: ImageBitmap,
    signal?: AbortSignal,
    photo?: CanvasImageSource | null,
  ): Promise<SegmentationResult> {
    if (signal?.aborted) return { ok: false, reason: "cancelled" };
    if (!this.session) {
      return { ok: false, reason: "model_load_failed", message: "The cutout model is not loaded." };
    }

    const started = performance.now();
    try {
      const size = photoPixelSize(image, photo instanceof HTMLImageElement ? photo : null);
      const fitted = fittedCanvasSize(size.width, size.height, CUTOUT_EDGE);
      // Draw into a canvas mobile Safari can read. A full-size OffscreenCanvas stays blank there.
      const drawn = drawPhoto(photoSources(image, photo), fitted.width, fitted.height);
      if (signal?.aborted) return { ok: false, reason: "cancelled" };
      const cutout = await this.session.remove(drawn.canvas);
      if (signal?.aborted) return { ok: false, reason: "cancelled" };

      return {
        ok: true,
        mask: foregroundMask(cutout, drawn.image.width, drawn.image.height),
        modelId: this.id,
        modelVersion: this.session.version,
        processingMs: Math.round(performance.now() - started),
      };
    } catch (error) {
      return {
        ok: false,
        reason: "processing_failed",
        message: error instanceof Error && error.message
          ? error.message
          : "The cutout could not be made on this device.",
      };
    }
  }
}
