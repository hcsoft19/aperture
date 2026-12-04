import { canvasToBlob, fittedCanvasSize, IOS_MAX_CANVAS_DIMENSION } from "@/features/editor/canvas-limits";
import { layoutEdit } from "@/features/editor/layout";
import type { EditDocument } from "@/features/editor/schema";

function pixelSize(source: CanvasImageSource & { width: number; height: number }) {
  if (
    "naturalWidth" in source &&
    typeof source.naturalWidth === "number" &&
    source.naturalWidth > 0 &&
    "naturalHeight" in source &&
    typeof source.naturalHeight === "number" &&
    source.naturalHeight > 0
  ) {
    return { width: source.naturalWidth, height: source.naturalHeight };
  }
  return { width: source.width, height: source.height };
}

export async function renderEditBlob(
  source: CanvasImageSource & { width: number; height: number },
  edit: EditDocument,
  mimeType: "image/jpeg" | "image/png",
) {
  const size = pixelSize(source);
  const layout = layoutEdit(size.width, size.height, edit);
  const fitted = fittedCanvasSize(layout.width, layout.height, IOS_MAX_CANVAS_DIMENSION);
  const canvas = document.createElement("canvas");
  canvas.width = fitted.width;
  canvas.height = fitted.height;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("The export could not be prepared.");
  }
  if (fitted.scale !== 1) context.scale(fitted.scale, fitted.scale);

  context.fillStyle = layout.background;
  context.fillRect(0, 0, layout.width, layout.height);
  context.save();
  context.translate(layout.width / 2 + edit.view.panX * layout.width * 0.4, layout.height / 2 + edit.view.panY * layout.height * 0.4);
  context.scale(edit.view.zoom, edit.view.zoom);
  context.translate(-layout.width / 2, -layout.height / 2);
  context.save();
  context.translate(layout.image.x, layout.image.y);
  context.rotate((layout.image.rotation * Math.PI) / 180);
  context.drawImage(source, -size.width / 2, -size.height / 2);
  context.restore();

  for (const mask of layout.masks) {
    context.save();
    context.translate(mask.x, mask.y);
    context.rotate((mask.rotation * Math.PI) / 180);
    context.fillStyle = mask.fill;
    context.fillRect(0, 0, mask.width, mask.height);
    context.restore();
  }
  context.restore();

  const labelSize = 16;
  if (layout.presentationEdited && edit.canvas.padding >= labelSize) {
    context.font = `${labelSize}px sans-serif`;
    context.fillStyle = edit.canvas.background === "#000000" ? "#FFFFFF" : "#292327";
    context.textBaseline = "top";
    context.fillText("Presentation edit", 12, layout.height - labelSize);
  }

  const blob = await canvasToBlob(canvas, mimeType, 0.92);
  if (!blob) {
    throw new Error("The export could not be prepared.");
  }

  return { blob, width: canvas.width, height: canvas.height };
}
