"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { startCaptureAction } from "@/features/capture/actions";
import type { CapturePatient, CaptureTarget } from "@/features/capture/queries";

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
  const initial = targets.some(
    (target) => target.treatmentId === initialTreatmentId,
  )
    ? (initialTreatmentId ?? "")
    : "";
  const [query, setQuery] = useState("");
  const [treatmentId, setTreatmentId] = useState(initial);
  const [sessionType, setSessionType] = useState<"baseline" | "follow_up">(
    targets.find((target) => target.treatmentId === initial)?.hasBaseline
      ? "follow_up"
      : "baseline",
  );
  const [confirmConsent, setConfirmConsent] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const selected = useMemo(
    () => targets.find((target) => target.treatmentId === treatmentId) ?? null,
    [targets, treatmentId],
  );
  const groups = useMemo(
    () => filterGroups(groupPatients(targets, patients), query),
    [targets, patients, query],
  );

  function choose(target: CaptureTarget) {
    setTreatmentId(target.treatmentId);
    setSessionType(target.hasBaseline ? "follow_up" : "baseline");
    setConfirmConsent(false);
    setMessage(null);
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

  return (
    <form className="flex max-w-xl flex-col gap-4" onSubmit={onSubmit}>
      {message ? (
        <p className="text-base text-destructive" role="alert">
          {message}
        </p>
      ) : null}
      <div className="flex flex-col gap-2">
        <Label htmlFor="capture-search">Patient or treatment</Label>
        <Input
          id="capture-search"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Search by name or treatment"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <Link
        href="/patients/new?from=capture"
        className={buttonVariants({ size: "lg", variant: "outline", className: "w-full" })}
      >
        New patient
      </Link>
      {groups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-muted/40 px-5 py-8">
          <p className="text-base leading-7 text-muted-foreground">
            {query.trim()
              ? "No patient or treatment matches that search."
              : "Add a patient and a treatment before starting a photography session."}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3" aria-label="Patients and treatments">
          {groups.map((group) => (
            <li key={group.patientId} className="rounded-2xl bg-card p-3 ring-1 ring-foreground/10">
              <p className="px-1 text-base font-medium">{group.patientName}</p>
              {group.treatments.length === 0 ? (
                <p className="mt-1 px-1 text-base leading-6 text-muted-foreground">
                  This patient has no treatment yet.
                </p>
              ) : (
                <ul className="mt-2 flex flex-col gap-2">
                  {group.treatments.map((target) => {
                    const current = target.treatmentId === treatmentId;
                    return (
                      <li key={target.treatmentId}>
                        <button
                          type="button"
                          aria-pressed={current}
                          onClick={() => choose(target)}
                          className={cn(
                            "flex min-h-14 w-full flex-col items-start justify-center rounded-xl px-4 py-3 text-left text-base ring-1 ring-foreground/10",
                            current ? "bg-accent ring-primary" : "bg-background",
                          )}
                        >
                          <span className="font-medium">{target.treatmentName}</span>
                          <span className="text-muted-foreground">
                            {target.bodyArea} · {target.protocolName}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <Link
                href={`/patients/${group.patientId}/treatments/new?from=capture`}
                className={buttonVariants({
                  size: "lg",
                  variant: "outline",
                  className: "mt-3 w-full",
                })}
              >
                New treatment for {group.patientName}
              </Link>
            </li>
          ))}
        </ul>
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
              <span>
                The patient agrees to clinical photographs for this treatment.
              </span>
            </label>
          ) : null}
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? "Starting…" : "Start session"}
          </Button>
        </>
      ) : (
        <p className="text-base leading-7 text-muted-foreground">
          Choose a treatment to start the session.
        </p>
      )}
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

function filterGroups(groups: PatientGroup[], query: string): PatientGroup[] {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return groups;
  }
  return groups.flatMap((group) => {
    if (group.patientName.toLowerCase().includes(needle)) {
      return [group];
    }
    const treatments = group.treatments.filter((target) =>
      `${target.treatmentName} ${target.bodyArea} ${target.protocolName}`
        .toLowerCase()
        .includes(needle),
    );
    return treatments.length > 0 ? [{ ...group, treatments }] : [];
  });
}
