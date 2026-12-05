import type { TreatmentStatus } from "@/features/patients/schemas";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export const treatmentStatusOptions: { value: TreatmentStatus; label: string }[] = [
  { value: "planned", label: "Planned" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export function sessionTypeLabel(type: "baseline" | "follow_up") {
  return type === "baseline" ? "Baseline" : "Follow-up";
}

export function sessionVisitPhrase(type: "baseline" | "follow_up") {
  return type === "baseline" ? "baseline" : "follow-up";
}

export function sameVisitExplanation(type: "baseline" | "follow_up") {
  if (type === "baseline") {
    return "Each photograph on this page is another angle of this baseline visit. Finish the session when those angles are saved. A follow-up is a separate session after this one is complete.";
  }

  return "Each photograph on this page is another angle of this follow-up visit. The baseline photographs stay in the finished baseline session.";
}

export function savedAngleMessage(angleName: string, type: "baseline" | "follow_up") {
  return `${angleName} is saved in this ${sessionVisitPhrase(type)}. The next angle is another photograph of the same visit.`;
}

export function treatmentPhotographGuide() {
  return "The first finished session is the baseline. Every photograph in it is a baseline angle of that visit. A follow-up is a later session, and every photograph in that session is a follow-up of the baseline.";
}

export function sessionStatusLabel(status: "draft" | "completed" | "cancelled") {
  if (status === "completed") {
    return "Completed";
  }

  if (status === "cancelled") {
    return "Cancelled";
  }

  return "Draft";
}

export function treatmentStatusLabel(status: TreatmentStatus) {
  return treatmentStatusOptions.find((option) => option.value === status)?.label ?? "Planned";
}

export function formatChartDate(value: string | null) {
  if (!value) {
    return null;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) {
    return null;
  }

  const month = MONTHS[Number(match[2]) - 1];
  if (!month) {
    return null;
  }

  return `${Number(match[3])} ${month} ${match[1]}`;
}
