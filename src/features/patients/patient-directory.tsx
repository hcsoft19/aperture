"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  filterDirectoryPatients,
  patientChartHref,
  patientInitials,
  patientsHref,
  type DirectoryPatient,
} from "./directory";

const LOADED_CAP = 200;

type PatientDirectoryProps = {
  patients: DirectoryPatient[];
  query: string;
  templateId: string | null;
};

export function PatientDirectory({ patients, query, templateId }: PatientDirectoryProps) {
  const [value, setValue] = useState(query);
  const visible = filterDirectoryPatients(patients, value);
  const clearHref = patientsHref(templateId);

  return (
    <div className="flex flex-col gap-4">
      <form
        action="/patients"
        className="sticky top-[calc(max(0.5rem,env(safe-area-inset-top))+3.25rem)] z-20 -mx-4 flex flex-col gap-2 border-b border-border bg-background/95 px-4 py-3 backdrop-blur-md sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none"
      >
        <Label className="text-base" htmlFor="patient-search">
          Search by name
        </Label>
        <div className="flex gap-2">
          <Input
            id="patient-search"
            name="q"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="First or last name"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className="h-12 min-w-0 flex-1"
          />
          {templateId ? <input type="hidden" name="template" value={templateId} /> : null}
          <button
            type="submit"
            className={buttonVariants({ size: "lg", className: "shrink-0" })}
          >
            Search
          </button>
        </div>
        {query ? (
          <Link
            href={clearHref}
            className={buttonVariants({
              size: "lg",
              variant: "outline",
              className: "w-full",
            })}
          >
            Clear search
          </Link>
        ) : null}
      </form>
      <p className="text-base leading-6 text-muted-foreground">
        Names narrow as you type. Search checks every chart.
      </p>
      <p aria-live="polite" className="text-base text-muted-foreground">
        {visible.length === 1 ? "1 chart" : `${visible.length} charts`}
      </p>
      {patients.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-muted/40 px-5 py-10 text-center">
          <p className="text-base leading-7 text-muted-foreground">
            {query.trim()
              ? "No charts match that search."
              : "No charts yet. A chart stays inside this clinic."}
          </p>
          {query.trim() ? null : (
            <Link href="/patients/new" className={buttonVariants({ size: "lg", className: "mt-4" })}>
              New chart
            </Link>
          )}
        </div>
      ) : visible.length === 0 ? (
        <p className="rounded-2xl bg-secondary px-5 py-6 text-base leading-7">
          No loaded chart matches. Search clinic looks through every chart.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {visible.map((patient) => {
            const name = `${patient.firstName} ${patient.lastName}`;
            const href = patientChartHref(patient.id, templateId);
            const detail = templateId
              ? "Start a new treatment"
              : patient.contactEmail;
            return (
              <li key={patient.id}>
                <Link
                  href={href}
                  className="flex min-h-14 items-center gap-3 rounded-xl bg-card px-4 py-3 text-base ring-1 ring-foreground/10 transition-colors hover:bg-secondary active:bg-secondary"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-base font-semibold text-accent-foreground"
                  >
                    {patientInitials(patient.firstName, patient.lastName)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{name}</span>
                    {detail ? (
                      <span className="mt-0.5 block truncate text-base leading-6 text-muted-foreground">
                        {detail}
                      </span>
                    ) : null}
                  </span>
                  <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-primary" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {!query && patients.length >= LOADED_CAP ? (
        <p className="text-base leading-7 text-muted-foreground">
          This list shows {LOADED_CAP} charts. Search clinic to find someone further down the alphabet.
        </p>
      ) : null}
    </div>
  );
}
