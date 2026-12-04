import type { ChangeEvent } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";

import { guidelineLabel, type GuidelineChoice } from "@/features/guidelines/model";

export function GuidelineSelect({
  id,
  choices,
  current = "",
  registration,
  value,
  onChange,
  describedBy,
}: {
  id: string;
  choices: readonly GuidelineChoice[];
  current?: string;
  registration?: UseFormRegisterReturn;
  value?: string;
  onChange?: (value: string) => void;
  describedBy?: string;
}) {
  const selected = value ?? current;
  const known = !selected || choices.some((choice) => choice.code === selected);
  return (
    <select
      id={id}
      className="min-h-11 w-full rounded-lg border border-input bg-card px-3 text-base"
      aria-describedby={describedBy}
      {...registration}
      {...(registration
        ? {}
        : {
            value: selected,
            onChange: (event: ChangeEvent<HTMLSelectElement>) => onChange?.(event.target.value),
          })}
    >
      <option value="">No guideline</option>
      {selected && !known ? <option value={selected}>{guidelineLabel(selected, choices)}</option> : null}
      {choices.map((choice) => (
        <option key={choice.code} value={choice.code}>
          {choice.name}
        </option>
      ))}
    </select>
  );
}
