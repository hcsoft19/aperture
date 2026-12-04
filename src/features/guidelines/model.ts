import { z } from "zod";

import { isUuid } from "@/lib/ids";

export const SYSTEM_GUIDELINES = [
  { code: "FACE_STANDARD", name: "Standard facial views" },
  { code: "DENTAL_STANDARD", name: "Dental documentation" },
  { code: "BODY_STANDARD", name: "Body documentation" },
] as const;

export const POSES = ["front", "left_45", "right_45", "left_90", "right_90", "open"] as const;

export type GuidelinePose = (typeof POSES)[number];

export const POSE_LABELS: Record<GuidelinePose, string> = {
  front: "Front",
  left_45: "Left 45°",
  right_45: "Right 45°",
  left_90: "Left profile",
  right_90: "Right profile",
  open: "No face guide",
};

const CLINIC_CODE = /^clinic_[0-9a-f]{32}$/;

export type GuidelineStepInput = {
  id?: string;
  name: string;
  instructions: string;
  required: boolean;
  pose: GuidelinePose;
};

export type GuidelineChoice = {
  code: string;
  name: string;
  source: "system" | "clinic";
  archived: boolean;
};

export type ClinicGuidelineStep = {
  id: string;
  name: string;
  instructions: string;
  required: boolean;
  pose: GuidelinePose;
  sortOrder: number;
};

export type ClinicGuideline = {
  id: string;
  code: string;
  name: string;
  steps: ClinicGuidelineStep[];
};

export function isGuidelinePose(value: string): value is GuidelinePose {
  return (POSES as readonly string[]).includes(value);
}

export function isAssignableProtocolCode(code: string) {
  return SYSTEM_GUIDELINES.some((item) => item.code === code) || CLINIC_CODE.test(code);
}

export function guidelineLabel(code: string | null | undefined, choices: readonly { code: string; name: string }[] = []) {
  if (!code) {
    return "No guideline";
  }
  return choices.find((item) => item.code === code)?.name ?? SYSTEM_GUIDELINES.find((item) => item.code === code)?.name ?? "Clinic guideline";
}

export function defaultInstruction(step: { name: string; pose: GuidelinePose }) {
  if (step.pose === "open") {
    return `Photograph ${step.name}. Keep the distance and the lighting consistent.`;
  }
  if (step.pose === "front") {
    return `Face the camera for ${step.name}. Keep a neutral expression unless this step asks for a smile.`;
  }
  return `Turn for ${step.name}. Keep the head height and the lighting consistent.`;
}

export const GUIDELINE_PRESETS: {
  id: string;
  name: string;
  detail: string;
  steps: GuidelineStepInput[];
}[] = [
  {
    id: "smile-pair",
    name: "Front smile, before and after",
    detail: "Two front photographs.",
    steps: [
      {
        name: "Smile before",
        pose: "front",
        required: true,
        instructions: "Front smile before treatment. Show the teeth and keep the head straight.",
      },
      {
        name: "Smile after",
        pose: "front",
        required: true,
        instructions: "Front smile after treatment. Match the distance and lighting of the before photograph.",
      },
    ],
  },
  {
    id: "one-front",
    name: "One front photograph",
    detail: "A single required front view.",
    steps: [
      {
        name: "Front",
        pose: "front",
        required: true,
        instructions: "Face the camera. Keep the expression neutral and the whole face visible.",
      },
    ],
  },
  {
    id: "face",
    name: "Standard facial views",
    detail: "Front, both 45° views, and both profiles.",
    steps: [
      { name: "Front", pose: "front", required: true, instructions: "Patient faces the camera. Eyes level, head straight, neutral expression." },
      { name: "Left 45°", pose: "left_45", required: true, instructions: "Patient turns about 45° toward their own left. Keep the whole face visible." },
      { name: "Right 45°", pose: "right_45", required: true, instructions: "Patient turns about 45° toward their own right. Keep the whole face visible." },
      { name: "Left profile", pose: "left_90", required: true, instructions: "Complete left profile. Nose, chin, forehead, and jawline stay visible." },
      { name: "Right profile", pose: "right_90", required: true, instructions: "Complete right profile. Nose, chin, forehead, and jawline stay visible." },
    ],
  },
  {
    id: "optional-front",
    name: "Optional front only",
    detail: "One front view the clinic can skip.",
    steps: [
      {
        name: "Front",
        pose: "front",
        required: false,
        instructions: "Face the camera when a front view is available. This step can be skipped.",
      },
    ],
  },
];

const stepSchema = z.object({
  id: z.string().refine(isUuid, "This photograph step is not available.").optional(),
  name: z.string().trim().min(1, "Name each photograph.").max(80, "Use 80 characters or fewer."),
  instructions: z.string().trim().max(500, "Use 500 characters or fewer."),
  required: z.boolean(),
  pose: z.enum(POSES),
});

export const guidelineDraftSchema = z.object({
  id: z.string().refine(isUuid, "This guideline is not available.").optional(),
  name: z.string().trim().min(1, "Enter a guideline name.").max(80, "Use 80 characters or fewer."),
  steps: z.array(stepSchema).min(1, "Add at least one photograph.").max(12, "Use 12 photographs or fewer."),
});

export type GuidelineDraft = z.infer<typeof guidelineDraftSchema>;

export function emptyGuidelineStep(): GuidelineStepInput {
  return {
    name: "Front",
    instructions: "",
    required: true,
    pose: "front",
  };
}
