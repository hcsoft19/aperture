import type { GuidelinePose } from "@/features/guidelines/model";

const TURN: Record<Exclude<GuidelinePose, "open">, { degrees: number; detail: string }> = {
  front: {
    degrees: 0,
    detail: "The patient faces the camera. The nose points at the lens.",
  },
  left_45: {
    degrees: 45,
    detail: "The patient turns about 45° toward their own left.",
  },
  right_45: {
    degrees: -45,
    detail: "The patient turns about 45° toward their own right.",
  },
  left_90: {
    degrees: 90,
    detail: "Full profile. The patient's left side faces the camera.",
  },
  right_90: {
    degrees: -90,
    detail: "Full profile. The patient's right side faces the camera.",
  },
};

export function faceGuideLeft(pose: string) {
  if (pose === "left_45") return "64%";
  if (pose === "right_45") return "36%";
  if (pose === "left_90") return "74%";
  if (pose === "right_90") return "26%";
  return "50%";
}

export function AngleGuide({ pose, name }: { pose: GuidelinePose; name: string }) {
  if (pose === "open") {
    return null;
  }
  const turn = TURN[pose];
  return (
    <div className="pointer-events-none absolute top-3 right-3 z-[2] w-44 rounded-xl bg-card/95 p-2 text-card-foreground">
      <p className="text-sm font-medium">{name}</p>
      <svg viewBox="0 0 88 96" className="mx-auto h-24 w-24" role="img" aria-label={`Angle guide for ${name}`}>
        <text x="44" y="10" textAnchor="middle" fontSize="8" fill="currentColor">
          Camera
        </text>
        <line x1="44" y1="12" x2="44" y2="24" stroke="currentColor" strokeWidth="1" />
        <g transform={`rotate(${turn.degrees} 44 56)`}>
          <ellipse cx="44" cy="58" rx="16" ry="18" fill="none" stroke="currentColor" strokeWidth="2" />
          <polygon points="44,34 37,48 51,48" fill="currentColor" />
        </g>
        <text x="4" y="92" fontSize="7" fill="currentColor">
          Patient right
        </text>
        <text x="84" y="92" textAnchor="end" fontSize="7" fill="currentColor">
          Patient left
        </text>
      </svg>
      <p className="text-sm leading-5">{turn.detail}</p>
    </div>
  );
}
