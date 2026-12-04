/**
 * On-device face box. Desktop Chrome does not ship the FaceDetector API.
 * Frames stay in the browser. Only the box is kept.
 */

export const LOCAL_FACE_DETECTOR_VERSION = "mediapipe-blazeface-1";

const WASM_BASE = "/vendor/mediapipe/wasm";
const MODEL_PATH = "/vendor/mediapipe/blaze_face_short_range.tflite";

type LocalBox = { originX: number; originY: number; width: number; height: number };
type LocalDetector = {
  detect: (image: CanvasImageSource) => { detections: { boundingBox?: LocalBox }[] };
};

let loading: Promise<LocalDetector | null> | null = null;
let attempts = 0;

export function loadLocalFaceDetector() {
  if (loading) {
    return loading;
  }
  if (attempts >= 2) {
    return Promise.resolve(null);
  }
  attempts += 1;
  loading = createLocalFaceDetector().catch(() => {
    loading = null;
    return null;
  });
  return loading;
}

async function createLocalFaceDetector(): Promise<LocalDetector | null> {
  const { FaceDetector, FilesetResolver } = await import("@mediapipe/tasks-vision");
  const fileset = await FilesetResolver.forVisionTasks(WASM_BASE, false);
  const detector = await FaceDetector.createFromOptions(fileset, {
    baseOptions: {
      modelAssetPath: MODEL_PATH,
      delegate: "CPU",
    },
    runningMode: "IMAGE",
    minDetectionConfidence: 0.5,
  });
  return {
    detect: (image) => detector.detect(image as HTMLCanvasElement),
  };
}

export async function localFaceBox(source: CanvasImageSource, width: number, height: number) {
  if (width < 2 || height < 2) {
    return null;
  }
  const detector = await loadLocalFaceDetector();
  if (!detector) {
    return null;
  }
  try {
    const box = detector.detect(source).detections[0]?.boundingBox;
    if (!box || box.width <= 0 || box.height <= 0) {
      return { found: false as const };
    }
    return { found: true as const, box };
  } catch {
    return null;
  }
}
