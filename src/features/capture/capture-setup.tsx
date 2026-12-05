"use client";

import { Check, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { startCaptureAction } from "@/features/capture/actions";
import type { CapturePatient, CaptureTarget } from "@/features/capture/queries";
import { RemoveTreatment } from "@/features/patients/remove-treatment";

type CaptureSetupProps = {
  targets: CaptureTarget[];
  patients?: CapturePatient[];
  initialTreatmentId?: string;
};

type PatientGroup = {
  patientId: string;
  patientName: string;
  treatments: CaptureTarget[];
};

export function CaptureSetup({
  targets,
  patients = [],
  initialTreatmentId,
}: CaptureSetupProps) {
  const groups = useMemo(() => groupPatients(targets, patients), [targets, patients]);
  const initialTarget = targets.find((target) => target.treatmentId === initialTreatmentId) ?? null;
  const listId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [patientId, setPatientId] = useState(initialTarget?.patientId ?? "");
  const [treatmentId, setTreatmentId] = useState(initialTarget?.treatmentId ?? "");
  const [sessionType, setSessionType] = useState<"baseline" | "follow_up">(
    initialTarget?.hasBaseline ? "follow_up" : "baseline",
  );
  const [confirmConsent, setConfirmConsent] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const patient = groups.find((group) => group.patientId === patientId) ?? null;
  const selected = patient?.treatments.find((target) => target.treatmentId === treatmentId) ?? null;
  const matches = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) {
      return groups;
    }
    return groups.filter((group) => group.patientName.toLowerCase().includes(needle));
  }, [groups, search]);

  useEffect(() => {
    if (!open) {
      return;
    }
    function closeOnOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [open]);

  function choosePatient(group: PatientGroup) {
    setPatientId(group.patientId);
    setTreatmentId("");
    setConfirmConsent(false);
    setMessage(null);
    setSearch("");
    setOpen(false);
    setHighlightedIndex(-1);
  }

  function chooseTreatment(target: CaptureTarget) {
    setTreatmentId(target.treatmentId);
    setSessionType(target.hasBaseline ? "follow_up" : "baseline");
    setConfirmConsent(false);
    setMessage(null);
  }

  function onPatientKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      setOpen(true);
      event.preventDefault();
      return;
    }
    if (!open) {
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIndex((current) => (matches.length === 0 ? -1 : (current + 1) % matches.length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIndex((current) =>
        matches.length === 0 ? -1 : (current <= 0 ? matches.length - 1 : current - 1),
      );
    } else if (event.key === "Enter" && highlightedIndex >= 0 && matches[highlightedIndex]) {
      event.preventDefault();
      choosePatient(matches[highlightedIndex]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) {
      setMessage("Choose a treatment before starting the session.");
      return;
    }
    setPending(true);
    setMessage(null);
    const result = await startCaptureAction({
      treatmentId,
      sessionType,
      confirmConsent,
    });
    if (result?.status === "error") {
      setMessage(result.message);
      setPending(false);
    }
  }

  const step = !patient ? 1 : !selected ? 2 : 3;

  return (
    <form className="flex max-w-xl flex-col gap-4" onSubmit={onSubmit}>
      <ol aria-label="Capture steps" className="grid grid-cols-3 gap-2">
        {[
          { n: 1, label: "Patient" },
          { n: 2, label: "Treatment" },
          { n: 3, label: "Session" },
        ].map((item) => {
          const current = item.n === step;
          const done = item.n < step;
          return (
            <li
              key={item.label}
              aria-current={current ? "step" : undefined}
              className={cn(
                "flex min-h-11 items-center justify-center rounded-full px-2 text-center text-base font-medium",
                current
                  ? "bg-primary text-primary-foreground"
                  : done
                    ? "bg-accent text-accent-foreground"
                    : "bg-muted text-muted-foreground",
              )}
            >
              {item.label}
            </li>
          );
        })}
      </ol>
      {message ? (
        <p className="text-base text-destructive" role="alert">
          {message}
        </p>
      ) : null}
      <div ref={containerRef} className="relative flex flex-col gap-2">
        <Label htmlFor="capture-patient">Patient</Label>
        <div className="relative">
          <Input
            id="capture-patient"
            role="combobox"
            type="text"
            enterKeyHint="search"
            autoComplete="off"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            placeholder="Search patients"
            className="pr-10"
            value={open ? search : (patient?.patientName ?? "")}
            onChange={(event) => {
              setSearch(event.target.value);
              setOpen(true);
              setHighlightedIndex(-1);
            }}
            onFocus={() => {
              setSearch("");
              setOpen(true);
            }}
            onKeyDown={onPatientKeyDown}
          />
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-muted-foreground",
              open && "rotate-180",
            )}
          />
        </div>
        {open ? (
          <ul
            id={listId}
            role="listbox"
            aria-label="Patients"
            className="absolute top-full right-0 left-0 z-50 mt-1 max-h-60 overflow-auto rounded-lg border border-input bg-card shadow-lg"
          >
            {matches.length === 0 ? (
              <li className="px-4 py-3 text-base text-muted-foreground">No patient matches that search.</li>
            ) : (
              matches.map((group, index) => (
                <li key={group.patientId}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={group.patientId === patientId}
                    className={cn(
                      "flex min-h-11 w-full items-center gap-2 px-3 text-left text-base",
                      highlightedIndex === index && "bg-muted",
                    )}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    onClick={() => choosePatient(group)}
                  >
                    <span className="flex size-5 items-center justify-center">
                      {group.patientId === patientId ? <Check aria-hidden="true" className="size-4 text-primary" /> : null}
                    </span>
                    {group.patientName}
                  </button>
                </li>
              ))
            )}
          </ul>
        ) : null}
      </div>
      <Link
        href="/patients/new?from=capture"
        className={buttonVariants({ size: "lg", variant: "outline", className: "w-full" })}
      >
        New patient
      </Link>
      {patient ? (
        <section className="flex flex-col gap-3" aria-label="Treatments">
          <h2 className="text-base font-medium">Treatments for {patient.patientName}</h2>
          {patient.treatments.length === 0 ? (
            <p className="text-base leading-7 text-muted-foreground">This patient has no treatment yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {patient.treatments.map((target) => {
                const current = target.treatmentId === treatmentId;
                return (
                  <li key={target.treatmentId}>
                    <button
                      type="button"
                      aria-pressed={current}
                      onClick={() => chooseTreatment(target)}
                      className={cn(
                        "flex min-h-14 w-full flex-col items-start justify-center rounded-xl px-4 py-3 text-left text-base ring-1 ring-foreground/10",
                        current ? "bg-accent ring-primary" : "bg-card",
                      )}
                    >
                      <span className="font-medium">{target.treatmentName}</span>
                      <span className="text-muted-foreground">
                        {target.bodyArea} · {target.protocolName}
                      </span>
                    </button>
                    <div className="mt-2">
                      <RemoveTreatment
                        patientId={target.patientId}
                        treatmentId={target.treatmentId}
                        treatmentName={target.treatmentName}
                        destination="capture"
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <Link
            href={`/patients/${patient.patientId}/treatments/new?from=capture`}
            className={buttonVariants({ size: "lg", variant: "outline", className: "w-full" })}
          >
            New treatment
          </Link>
        </section>
      ) : (
        <p className="text-base leading-7 text-muted-foreground">
          Search for a patient, then choose one treatment.
        </p>
      )}
      {selected ? (
        <>
          <p className="text-base text-muted-foreground">
            Selected guideline: {selected.protocolName}
          </p>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-base font-medium">Session</legend>
            <label
              className={cn(
                "flex min-h-14 items-center gap-3 rounded-xl px-4 text-base ring-1 ring-foreground/10",
                sessionType === "baseline" ? "bg-accent ring-primary" : "bg-card",
              )}
            >
              <input
                type="radio"
                name="session-type"
                className="size-6"
                checked={sessionType === "baseline"}
                onChange={() => setSessionType("baseline")}
              />
              Baseline
            </label>
            <label
              className={cn(
                "flex min-h-14 items-center gap-3 rounded-xl px-4 text-base ring-1 ring-foreground/10",
                sessionType === "follow_up" ? "bg-accent ring-primary" : "bg-card",
                !selected.hasBaseline && "opacity-60",
              )}
            >
              <input
                type="radio"
                name="session-type"
                className="size-6"
                checked={sessionType === "follow_up"}
                disabled={!selected.hasBaseline}
                onChange={() => setSessionType("follow_up")}
              />
              Follow-up
            </label>
            {!selected.hasBaseline ? (
              <p className="text-base text-muted-foreground">
                A follow-up waits until this treatment has a finished baseline.
              </p>
            ) : null}
          </fieldset>
          {!selected.hasConsent ? (
            <label className="flex min-h-14 items-start gap-3 rounded-xl bg-card px-4 py-3 text-base ring-1 ring-foreground/10">
              <input
                type="checkbox"
                className="mt-1 size-6"
                checked={confirmConsent}
                onChange={(event) => setConfirmConsent(event.target.checked)}
              />
              <span>The patient agrees to clinical photographs for this treatment.</span>
            </label>
          ) : null}
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? "Starting…" : "Start session"}
          </Button>
        </>
      ) : null}
    </form>
  );
}

function groupPatients(targets: CaptureTarget[], patients: CapturePatient[]): PatientGroup[] {
  const groups = new Map<string, PatientGroup>();
  for (const patient of patients) {
    groups.set(patient.patientId, {
      patientId: patient.patientId,
      patientName: patient.patientName,
      treatments: [],
    });
  }
  for (const target of targets) {
    const group = groups.get(target.patientId) ?? {
      patientId: target.patientId,
      patientName: target.patientName,
      treatments: [],
    };
    group.treatments.push(target);
    groups.set(target.patientId, group);
  }
  return [...groups.values()];
}
