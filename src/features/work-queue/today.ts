import { formatChartDate } from "@/features/patients/labels";

import type { QueueItem } from "./queue";

const MAX_ACTIONS = 3;

export type TodayReminder = {
  id: string;
  patientName: string;
  treatmentName: string;
  dueOn: string;
};

export type TodayAction = {
  id: string;
  href: string;
  label: string;
};

export type TodayBoard = {
  drafts: number | null;
  consent: number | null;
  due: number | null;
  actions: TodayAction[];
  clear: boolean;
  note: string | null;
};

export function buildTodayBoard(input: {
  items: QueueItem[] | null;
  reminders: TodayReminder[] | null;
}): TodayBoard {
  const items = input.items ?? [];
  const reminders = input.reminders ?? [];
  const drafts = items.filter((item) => item.kind === "incomplete");
  const consent = items.filter((item) => item.kind === "consent");
  const actions: TodayAction[] = [];

  for (const item of drafts) {
    if (actions.length >= MAX_ACTIONS) break;
    actions.push({ id: item.id, href: item.href, label: item.label });
  }

  for (const reminder of reminders) {
    if (actions.length >= MAX_ACTIONS) break;
    const due = formatChartDate(reminder.dueOn) ?? reminder.dueOn;
    const treatment = reminder.treatmentName.trim();
    actions.push({
      id: `due:${reminder.id}`,
      href: "/clinic/reminders",
      label: treatment
        ? `Follow-up due ${due} for ${reminder.patientName}, ${treatment}`
        : `Follow-up due ${due} for ${reminder.patientName}`,
    });
  }

  for (const item of consent) {
    if (actions.length >= MAX_ACTIONS) break;
    actions.push({ id: item.id, href: item.href, label: item.label });
  }

  const notes = [
    input.items === null ? "The work queue could not be loaded." : null,
    input.reminders === null ? "Reminders could not be loaded." : null,
  ].filter((note): note is string => Boolean(note));

  const settled = input.items !== null && input.reminders !== null;

  return {
    drafts: input.items === null ? null : drafts.length,
    consent: input.items === null ? null : consent.length,
    due: input.reminders === null ? null : reminders.length,
    actions,
    clear:
      settled &&
      drafts.length === 0 &&
      consent.length === 0 &&
      reminders.length === 0,
    note: notes.length > 0 ? notes.join(" ") : null,
  };
}
