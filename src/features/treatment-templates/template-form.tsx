"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GuidelineSelect } from "@/features/guidelines/guideline-select";
import type { GuidelineChoice } from "@/features/guidelines/model";
import {
  createTreatmentTemplateAction,
  updateTreatmentTemplateAction,
} from "@/features/treatment-templates/actions";
import {
  templateFormValues,
  treatmentTemplateSchema,
  type TreatmentTemplate,
  type TreatmentTemplateInput,
  type TreatmentTemplateValues,
} from "@/features/treatment-templates/model";

const emptyTemplate: TreatmentTemplateInput = {
  name: "",
  category: "",
  bodyArea: "",
  protocolCode: "FACE_STANDARD",
  followUpDays: "",
};

export function TreatmentTemplateForm({
  guidelines,
  template = null,
}: {
  guidelines: GuidelineChoice[];
  template?: TreatmentTemplate | null;
}) {
  const editing = template !== null;
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const form = useForm<TreatmentTemplateInput, unknown, TreatmentTemplateValues>({
    resolver: zodResolver(treatmentTemplateSchema),
    defaultValues: template ? templateFormValues(template) : emptyTemplate,
  });
  const errors = form.formState.errors;
  const fieldPrefix = editing ? "edit-template" : "template";

  const onSubmit = form.handleSubmit(async (values) => {
    setMessage(null);
    setSaved(false);
    const result = editing
      ? await updateTreatmentTemplateAction(template.id, values)
      : await createTreatmentTemplateAction(values);
    if (result.status === "error") {
      setMessage(result.message);
      return;
    }
    if (!editing) {
      form.reset(emptyTemplate);
    }
    setSaved(true);
  });

  return (
    <section aria-labelledby={`${fieldPrefix}-heading`} className="max-w-md">
      <h2 id={`${fieldPrefix}-heading`} className="text-2xl font-semibold tracking-tight">
        {editing ? "Edit template" : "New template"}
      </h2>
      <p className="mt-2 text-base leading-7 text-muted-foreground">
        {editing
          ? "Change this template for the next treatment you start. Treatments already on a chart stay as they are."
          : "Save a reusable treatment for this clinic. Applying it later starts a new draft and leaves existing treatments unchanged."}
      </p>
      <form className="mt-5 flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        {message ? (
          <p className="text-base text-destructive" role="alert">
            {message}
          </p>
        ) : null}
        {saved ? (
          <p className="text-base text-foreground" role="status">
            {editing ? "Template updated." : "Template saved."}
          </p>
        ) : null}
        <TextField
          id={`${fieldPrefix}-name`}
          label="Template name"
          error={errors.name?.message}
          registration={form.register("name")}
        />
        <TextField
          id={`${fieldPrefix}-category`}
          label="Category"
          error={errors.category?.message}
          registration={form.register("category")}
        />
        <TextField
          id={`${fieldPrefix}-body-area`}
          label="Body area"
          error={errors.bodyArea?.message}
          registration={form.register("bodyArea")}
        />
        <div className="flex flex-col gap-2">
          <Label className="text-base" htmlFor={`${fieldPrefix}-protocol`}>
            Photography guideline
          </Label>
          <GuidelineSelect
            id={`${fieldPrefix}-protocol`}
            choices={guidelines}
            current={form.watch("protocolCode") ?? ""}
            registration={form.register("protocolCode")}
            describedBy={errors.protocolCode ? `${fieldPrefix}-protocol-error` : undefined}
          />
          {errors.protocolCode?.message ? (
            <p id={`${fieldPrefix}-protocol-error`} className="text-base text-destructive" role="alert">
              {errors.protocolCode.message}
            </p>
          ) : null}
        </div>
        <TextField
          id={`${fieldPrefix}-follow-up`}
          label="Follow-up days"
          hint="Optional. Enter 1 to 3650 days, or leave blank."
          error={errors.followUpDays?.message}
          registration={form.register("followUpDays")}
          inputMode="numeric"
        />
        <Button
          type="submit"
          size="lg"
          className="w-full cursor-pointer sm:w-auto"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting
            ? "Saving template…"
            : editing
              ? "Save changes"
              : "Save template"}
        </Button>
      </form>
    </section>
  );
}

function TextField({
  id,
  label,
  error,
  hint,
  registration,
  inputMode,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  registration: ReturnType<
    ReturnType<typeof useForm<TreatmentTemplateInput>>["register"]
  >;
  inputMode?: "numeric" | "text";
}) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-2">
      <Label className="text-base" htmlFor={id}>
        {label}
      </Label>
      <Input
        id={id}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        {...registration}
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-base leading-7 text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-base text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
