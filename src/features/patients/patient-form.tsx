"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { genderOptions } from "@/features/gallery/models";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createPatientAction,
  updatePatientAction,
} from "@/features/patients/actions";
import { patientSchema, type PatientValues } from "@/features/patients/schemas";

type PatientFormProps = {
  patientId?: string;
  defaultValues: PatientValues;
  submitLabel: string;
  pendingLabel: string;
  destination?: "capture";
};

export function PatientForm({
  patientId,
  defaultValues,
  submitLabel,
  pendingLabel,
  destination,
}: PatientFormProps) {
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm<PatientValues>({
    resolver: zodResolver(patientSchema),
    defaultValues,
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setMessage(null);
    const result = patientId
      ? await updatePatientAction(patientId, values)
      : await createPatientAction(values, destination);
    if (result?.status === "error") {
      setMessage(result.message);
    }
  });

  return (
    <form
      className="flex max-w-md flex-col gap-4"
      onSubmit={onSubmit}
      noValidate
    >
      {message ? (
        <p className="text-sm text-destructive" role="alert">
          {message}
        </p>
      ) : null}
      <Field
        id="first-name"
        label="First name"
        error={form.formState.errors.firstName?.message}
        autoComplete="given-name"
        registration={form.register("firstName")}
      />
      <Field
        id="last-name"
        label="Last name"
        error={form.formState.errors.lastName?.message}
        autoComplete="family-name"
        registration={form.register("lastName")}
      />
      <div className="flex flex-col gap-2">
        <Label htmlFor="patient-gender">Patient gender (optional)</Label>
        <select
          id="patient-gender"
          className="min-h-11 rounded-lg border border-input bg-card px-3 text-base"
          {...form.register("gender")}
        >
          {genderOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <p className="text-base text-muted-foreground">
          Record only information supplied by the patient.
        </p>
      </div>
      <Field
        id="date-of-birth"
        label="Date of birth"
        type="date"
        error={form.formState.errors.dateOfBirth?.message}
        registration={form.register("dateOfBirth")}
      />
      <Field
        id="contact-email"
        label="Contact email"
        type="email"
        autoComplete="email"
        error={form.formState.errors.contactEmail?.message}
        registration={form.register("contactEmail")}
      />
      <Field
        id="phone"
        label="Phone"
        type="tel"
        autoComplete="tel"
        error={form.formState.errors.phone?.message}
        registration={form.register("phone")}
      />
      <Button type="submit" size="lg" className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 w-full lg:static" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? pendingLabel : submitLabel}
      </Button>
    </form>
  );
}

function Field({
  id,
  label,
  error,
  registration,
  type = "text",
  autoComplete,
}: {
  id: string;
  label: string;
  error?: string;
  registration: ReturnType<
    ReturnType<typeof useForm<PatientValues>>["register"]
  >;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...registration}
      />
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
