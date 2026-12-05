import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CaptureWizard } from "@/features/capture/capture-wizard";
import { assessSource } from "@/features/capture/guidance/sample";
import { describePhotograph, jpegFromDecodedBitmap } from "@/features/capture/media";
import { cancelCaptureAction, finishCaptureAction, preparePhotoAction } from "@/features/capture/actions";
import type { CaptureSessionView } from "@/features/capture/queries";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  unstable_rethrow: (error: unknown) => {
    if (
      typeof error === "object" &&
      error !== null &&
      "digest" in error &&
      typeof error.digest === "string" &&
      error.digest.startsWith("NEXT_REDIRECT")
    ) {
      throw error;
    }
  },
}));
vi.mock("@/features/capture/actions", () => ({ preparePhotoAction: vi.fn(), discardPhotoAction: vi.fn(), finalizePhotoAction: vi.fn(), finishCaptureAction: vi.fn(), cancelCaptureAction: vi.fn() }));
vi.mock("@/features/capture/media", () => ({
  describePhotograph: vi.fn(),
  isCaptureMime: (value: string) => value === "image/jpeg" || value === "image/png" || value === "image/webp",
  frameFromVideo: vi.fn(),
  jpegFromDecodedBitmap: vi.fn(),
}));
vi.mock("@/lib/supabase/client", () => ({ createClient: vi.fn() }));
vi.mock("@/features/capture/quality-actions", () => ({ recordCaptureQualityAction: vi.fn(), saveCaptureSettingsAction: vi.fn() }));
vi.mock("@/features/capture/guidance/sample", () => ({
  assessSource: vi.fn(async () => ({
    assessment: {
      version: 1,
      detector: "none",
      detectorVersion: "none",
      status: "poor",
      warnings: ["blur"],
      metrics: {
        faceCenterX: null,
        faceCenterY: null,
        faceWidth: null,
        faceHeight: null,
        yaw: null,
        pitch: null,
        roll: null,
        sharpness: 0,
        exposure: 0.5,
        stability: 1,
      },
      instruction: "Hold the phone still. The picture is too soft.",
    },
    luminance: null,
  })),
}));

const session: CaptureSessionView = {
  id: "demo-session", status: "draft", sessionType: "baseline", patientName: "Demo Patient", treatmentName: "Demo", bodyArea: "Face",
  protocol: { id: "protocol", code: "DEMO", version: 1, name: "Demo protocol", angles: [{ id: "front", code: "front", name: "Front", sortOrder: 1, instructions: "Face the camera.", required: true, pose: "front" }] },
  photos: [], references: [], comparisons: [], guidanceEnabled: false, canManageGuidance: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("URL", { createObjectURL: () => "blob:demo", revokeObjectURL: vi.fn() });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

async function submitPhoto() {
  const user = userEvent.setup();
  render(<CaptureWizard session={session} />);
  await user.upload(screen.getByLabelText("Use a saved photograph"), new File(["invalid bytes"], "photo.jpg", { type: "image/jpeg" }));
  for (const label of ["The face matches the guide.", "The lighting is even.", "The expression is neutral."]) await user.click(screen.getByRole("checkbox", { name: label }));
  await user.click(screen.getByRole("button", { name: "Use this photograph" }));
  return user;
}

describe("capture error recovery", () => {
  it("shows an unreadable-image error and lets the user retake without uploading", async () => {
    vi.mocked(describePhotograph).mockResolvedValue(null);
    const user = await submitPhoto();
    expect(await screen.findByRole("alert")).toHaveTextContent("could not be read");
    expect(jpegFromDecodedBitmap).not.toHaveBeenCalled();
    expect(preparePhotoAction).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Discard session" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Retake" }));
    expect(screen.getByLabelText("Use a saved photograph")).toBeInTheDocument();
  });

  it("unlocks retry and discard when the server action unexpectedly rejects", async () => {
    vi.mocked(describePhotograph).mockResolvedValue({ width: 1200, height: 1600, sha256: "a".repeat(64), mimeType: "image/jpeg", fileSizeBytes: 60 });
    vi.mocked(preparePhotoAction).mockRejectedValue(new Error("Network unavailable"));
    await submitPhoto();
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again or choose another photograph");
    expect(screen.getByRole("button", { name: "Use this photograph" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Discard session" })).toBeEnabled();
  });

  it("accepts an untyped photograph the browser can decode and saves that JPEG", async () => {
    const jpeg = new File([Uint8Array.from([1, 2, 3])], "photograph.jpg", { type: "image/jpeg" });
    vi.mocked(jpegFromDecodedBitmap).mockResolvedValue(jpeg);
    vi.mocked(describePhotograph).mockResolvedValue({ width: 1200, height: 1600, sha256: "b".repeat(64), mimeType: "image/jpeg", fileSizeBytes: jpeg.size });
    vi.mocked(preparePhotoAction).mockResolvedValue({ status: "error", message: "The photograph could not be saved." });
    const user = userEvent.setup({ applyAccept: false });
    render(<CaptureWizard session={session} />);
    await user.upload(screen.getByLabelText("Use a saved photograph"), new File(["phone"], "IMG_0001", { type: "" }));
    expect(await screen.findByRole("img", { name: "Review of Front" })).toBeInTheDocument();
    for (const label of ["The face matches the guide.", "The lighting is even.", "The expression is neutral."]) {
      await user.click(screen.getByRole("checkbox", { name: label }));
    }
    await user.click(screen.getByRole("button", { name: "Use this photograph" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The photograph could not be saved.");
    expect(describePhotograph).toHaveBeenCalledWith(jpeg);
    expect(jpegFromDecodedBitmap).toHaveBeenCalledOnce();
  });

  it("shows the existing message and leaves Capture disabled when an untyped file cannot be decoded", async () => {
    vi.mocked(jpegFromDecodedBitmap).mockResolvedValue(null);
    const user = userEvent.setup({ applyAccept: false });
    render(<CaptureWizard session={session} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Capture" })).toBeDisabled());
    await user.upload(screen.getByLabelText("Use a saved photograph"), new File(["not-an-image"], "IMG_0001", { type: "" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Use a JPEG, PNG, or WebP photograph.");
    expect(screen.getByRole("button", { name: "Capture" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Use this photograph" })).not.toBeInTheDocument();
  });

  it("keeps JPEG, PNG, and WebP on the saved-photograph path", async () => {
    const user = userEvent.setup();
    for (const type of ["image/jpeg", "image/png", "image/webp"] as const) {
      cleanup();
      vi.clearAllMocks();
      render(<CaptureWizard session={session} />);
      await user.upload(screen.getByLabelText("Use a saved photograph"), new File(["pixels"], "photo", { type }));
      expect(await screen.findByRole("img", { name: "Review of Front" })).toBeInTheDocument();
      expect(jpegFromDecodedBitmap).not.toHaveBeenCalled();
    }
  });

  it("shows a plain error and enables Finish and Discard when finishing throws", async () => {
    vi.mocked(finishCaptureAction).mockRejectedValue(new Error("offline"));
    const user = userEvent.setup();
    render(<CaptureWizard session={session} />);
    await user.click(screen.getByRole("button", { name: "Finish session" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The session could not be finished.");
    expect(screen.getByRole("button", { name: "Finish session" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Discard session" })).toBeEnabled();
  });

  it("shows a plain error and enables Finish and Discard when cancelling throws", async () => {
    vi.mocked(cancelCaptureAction).mockRejectedValue(new Error("offline"));
    const user = userEvent.setup();
    render(<CaptureWizard session={session} />);
    await user.click(screen.getByRole("button", { name: "Discard session" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The session could not be finished.");
    expect(screen.getByRole("button", { name: "Finish session" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Discard session" })).toBeEnabled();
  });

  it("shows a returned finish error and enables the buttons again", async () => {
    vi.mocked(finishCaptureAction).mockResolvedValue({ status: "error", message: "Add a reason for the missing angles." });
    const user = userEvent.setup();
    render(<CaptureWizard session={session} />);
    await user.click(screen.getByRole("button", { name: "Finish session" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Add a reason for the missing angles.");
    expect(screen.getByRole("button", { name: "Finish session" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Discard session" })).toBeEnabled();
  });

  it("leaves Finish and Discard disabled when finishing does not return", async () => {
    vi.mocked(finishCaptureAction).mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    render(<CaptureWizard session={session} />);
    await user.click(screen.getByRole("button", { name: "Finish session" }));
    expect(screen.getByRole("button", { name: "Finish session" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Discard session" })).toBeDisabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("accepts an unguided photograph without a softness retake", async () => {
    const unguided: CaptureSessionView = {
      ...session,
      sessionType: "follow_up",
      protocol: null,
      guidanceEnabled: true,
    };
    vi.mocked(describePhotograph).mockResolvedValue({
      width: 1200,
      height: 1600,
      sha256: "c".repeat(64),
      mimeType: "image/jpeg",
      fileSizeBytes: 40,
    });
    vi.mocked(preparePhotoAction).mockResolvedValue({ status: "error", message: "The photograph could not be saved." });
    const user = userEvent.setup();
    render(<CaptureWizard session={unguided} guidanceEnabled />);
    await user.upload(screen.getByLabelText("Use a saved photograph"), new File(["pixels"], "photo.jpg", { type: "image/jpeg" }));
    expect(await screen.findByRole("img", { name: "Review of photograph" })).toBeInTheDocument();
    expect(screen.queryByText("Hold the phone still. The picture is too soft.")).not.toBeInTheDocument();
    expect(assessSource).not.toHaveBeenCalled();
    const save = screen.getByRole("button", { name: "Use this photograph" });
    expect(save).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: "This is the photograph to keep." }));
    expect(save).toBeEnabled();
    await user.click(save);
    await waitFor(() => expect(preparePhotoAction).toHaveBeenCalledWith(expect.objectContaining({ angleId: null })));
  });

  it("does not treat navigation as a failed finish", async () => {
    const redirectError = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;replace;/capture/demo-session;307;",
    });
    vi.mocked(finishCaptureAction).mockRejectedValue(redirectError);
    const user = userEvent.setup();
    render(<CaptureWizard session={session} />);
    const rejections: unknown[] = [];
    const onRejection = (error: unknown) => {
      rejections.push(error);
    };
    process.on("unhandledRejection", onRejection);
    try {
      await user.click(screen.getByRole("button", { name: "Finish session" }));
      await vi.waitFor(() => expect(rejections).toContain(redirectError));
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Finish session" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Discard session" })).toBeDisabled();
    } finally {
      process.off("unhandledRejection", onRejection);
    }
  });
});

describe("capture visit labels", () => {
  it("offers save and edit for a camera or uploaded photograph", async () => {
    const user = userEvent.setup();
    render(<CaptureWizard session={{ ...session, patientId: "patient-1", treatmentId: "treatment-1" }} />);
    await user.upload(
      screen.getByLabelText("Use a saved photograph"),
      new File(["pixels"], "photo.jpg", { type: "image/jpeg" }),
    );
    const edit = await screen.findByRole("button", { name: "Save and edit" });
    expect(edit).toBeDisabled();
    for (const label of ["The face matches the guide.", "The lighting is even.", "The expression is neutral."]) {
      await user.click(screen.getByRole("checkbox", { name: label }));
    }
    expect(edit).toBeEnabled();
  });

  it("says later photographs in an open baseline belong to that same visit", async () => {
    const user = userEvent.setup();
    render(<CaptureWizard session={session} />);
    expect(screen.queryByRole("img", { name: "Angle guide for Front" })).not.toBeInTheDocument();
    const showAngleHelp = screen.getByRole("button", { name: "Show angle help" });
    expect(showAngleHelp).toHaveAttribute("aria-pressed", "false");
    await user.click(showAngleHelp);
    expect(screen.getByRole("img", { name: "Angle guide for Front" })).toBeInTheDocument();
    expect(screen.getByText("The patient faces the camera. The nose points at the lens.")).toBeInTheDocument();
    const hideAngleHelp = screen.getByRole("button", { name: "Hide angle help" });
    expect(hideAngleHelp).toHaveAttribute("aria-pressed", "true");
    await user.click(hideAngleHelp);
    expect(screen.queryByRole("img", { name: "Angle guide for Front" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Take photograph" })).toBeInTheDocument();
    expect(screen.getByText("Tap the picture to take the photograph.")).toBeInTheDocument();
    expect(screen.getByText("Baseline", { exact: true })).toBeInTheDocument();
    expect(screen.getByText("Photograph 1 of 1 in this baseline")).toBeInTheDocument();
    expect(screen.getByText(/another angle of this baseline visit/)).toBeInTheDocument();
    expect(screen.getByText(/A follow-up is a separate session/)).toBeInTheDocument();
  });

  it("names a saved angle as part of the baseline visit", () => {
    render(
      <CaptureWizard
        session={{
          ...session,
          photos: [{ id: "photo-1", angleId: "front", previewUrl: null, quality: null }],
        }}
      />,
    );
    expect(
      screen.getByText("Front is saved in this baseline. The next angle is another photograph of the same visit."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Front · saved" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show angle help" })).not.toBeInTheDocument();
  });

  it("labels an open follow-up as its own visit", () => {
    render(<CaptureWizard session={{ ...session, sessionType: "follow_up" }} />);
    expect(screen.getByText("Follow-up", { exact: true })).toBeInTheDocument();
    expect(screen.getByText("Photograph 1 of 1 in this follow-up")).toBeInTheDocument();
    expect(screen.getByText(/another angle of this follow-up visit/)).toBeInTheDocument();
  });

  it("shows the baseline behind a follow-up and hides it from the photograph", async () => {
    const user = userEvent.setup();
    render(
      <CaptureWizard
        session={{
          ...session,
          sessionType: "follow_up",
          references: [{ id: "base", angleId: "front", previewUrl: "/baseline.jpg", quality: null }],
        }}
      />,
    );
    expect(screen.getByRole("img", { name: "Baseline photograph" })).toHaveAttribute("src", "/baseline.jpg");
    await user.click(screen.getByRole("button", { name: "Hide previous photograph" }));
    expect(screen.queryByRole("img", { name: "Baseline photograph" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show previous photograph" })).toHaveAttribute("aria-pressed", "false");
  });

  it("shows the baseline behind an unguided follow-up in capture order", () => {
    render(
      <CaptureWizard
        session={{
          ...session,
          sessionType: "follow_up",
          protocol: null,
          references: [{ id: "base", angleId: null, previewUrl: "/baseline.jpg", capturedAt: "2026-01-01T00:00:00Z", quality: null }],
        }}
      />,
    );
    expect(screen.getByRole("img", { name: "Baseline photograph" })).toHaveAttribute("src", "/baseline.jpg");
    expect(screen.getByRole("button", { name: "Hide previous photograph" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show angle help" })).not.toBeInTheDocument();
  });
});
