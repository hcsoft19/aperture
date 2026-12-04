"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { removeGuidelineAction, saveGuidelineAction } from "@/features/guidelines/actions";
import {
  GUIDELINE_PRESETS,
  POSE_LABELS,
  POSES,
  emptyGuidelineStep,
  type GuidelinePose,
  type GuidelineStepInput,
} from "@/features/guidelines/model";
import type { ClinicGuideline } from "@/features/guidelines/model";

export function GuidelineLibrary({
  guidelines,
  canManage,
}: {
  guidelines: ClinicGuideline[];
  canManage: boolean;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const selected = editing === "new" ? null : guidelines.find((item) => item.id === editing) ?? null;

  if (!canManage) {
    return (
      <p className="max-w-2xl text-base leading-7 text-muted-foreground">
        A clinic administrator can create and edit guidelines. You can still choose one on a treatment or during a session.
      </p>
    );
  }

  if (editing) {
    return (
      <GuidelineEditor
        guideline={selected}
        onBack={() => setEditing(null)}
        onSaved={(id) => setEditing(id)}
      />
    );
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <Button type="button" size="lg" className="w-full sm:w-auto" onClick={() => setEditing("new")}>
        New guideline
      </Button>
      {guidelines.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-muted/40 px-5 py-8 text-base leading-7 text-muted-foreground">
          This clinic has no guidelines yet. Start with a front smile, a full face series, or a single photograph.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {guidelines.map((guideline) => (
            <li key={guideline.id} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold">{guideline.name}</h2>
                  <p className="mt-1 text-base text-muted-foreground">
                    {guideline.steps.length} {guideline.steps.length === 1 ? "photograph" : "photographs"}
                    {" · "}
                    {guideline.steps.filter((step) => step.required).length} required
                  </p>
                </div>
                <Button type="button" size="lg" variant="outline" onClick={() => setEditing(guideline.id)}>
                  Edit
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function GuidelineEditor({
  guideline,
  onBack,
  onSaved,
}: {
  guideline: ClinicGuideline | null;
  onBack: () => void;
  onSaved: (id: string) => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(guideline?.name ?? "");
  const [steps, setSteps] = useState<GuidelineStepInput[]>(
    guideline?.steps.map((step) => ({
      id: step.id,
      name: step.name,
      instructions: step.instructions,
      required: step.required,
      pose: step.pose,
    })) ?? [emptyGuidelineStep()],
  );
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  function applyPreset(presetId: string) {
    const preset = GUIDELINE_PRESETS.find((item) => item.id === presetId);
    if (!preset) {
      return;
    }
    setName(preset.name);
    setSteps(preset.steps.map((step) => ({ ...step })));
    setMessage(null);
  }

  async function save() {
    setPending(true);
    setMessage(null);
    const result = await saveGuidelineAction({
      id: guideline?.id,
      name,
      steps,
    });
    setPending(false);
    if (result.status === "error") {
      setMessage(result.message);
      return;
    }
    if (result.status === "saved") {
      onSaved(result.id);
      router.refresh();
    }
  }

  async function remove() {
    if (!guideline) {
      return;
    }
    setPending(true);
    setMessage(null);
    const result = await removeGuidelineAction(guideline.id);
    setPending(false);
    if (result.status === "error") {
      setMessage(result.message);
      return;
    }
    onBack();
    router.refresh();
  }

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <Button type="button" variant="outline" size="lg" className="w-full sm:w-auto" onClick={onBack}>
        All guidelines
      </Button>
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">{guideline ? "Edit guideline" : "New guideline"}</h2>
        <p className="mt-2 text-base leading-7 text-muted-foreground">
          Add the photographs this clinic wants. Mark a step optional when it can be skipped. Choose no face guide when the picture is not a posed face.
        </p>
      </div>
      {message ? (
        <p className="text-base text-destructive" role="alert">
          {message}
        </p>
      ) : null}
      <div className="flex flex-col gap-2">
        <p className="text-base font-medium">Start from</p>
        <div className="flex flex-col gap-2">
          {GUIDELINE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="min-h-11 rounded-xl bg-secondary px-4 py-2 text-left text-base text-primary"
              onClick={() => applyPreset(preset.id)}
            >
              <span className="font-medium">{preset.name}</span>
              <span className="mt-0.5 block text-muted-foreground">{preset.detail}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="guideline-name">Guideline name</Label>
        <Input id="guideline-name" value={name} onChange={(event) => setName(event.target.value)} />
      </div>
      <ol className="flex flex-col gap-4">
        {steps.map((step, index) => (
          <li key={step.id ?? `new-${index}`} className="flex flex-col gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
            <p className="text-base font-medium">Photograph {index + 1}</p>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`step-name-${index}`}>Name</Label>
              <Input
                id={`step-name-${index}`}
                value={step.name}
                onChange={(event) => updateStep(index, { name: event.target.value })}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`step-pose-${index}`}>Framing</Label>
              <select
                id={`step-pose-${index}`}
                className="min-h-11 rounded-lg border border-input bg-card px-3 text-base"
                value={step.pose}
                onChange={(event) => updateStep(index, { pose: event.target.value as GuidelinePose })}
              >
                {POSES.map((pose) => (
                  <option key={pose} value={pose}>
                    {POSE_LABELS[pose]}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex min-h-11 items-center gap-3 text-base">
              <input
                type="checkbox"
                className="size-6"
                checked={step.required}
                onChange={(event) => updateStep(index, { required: event.target.checked })}
              />
              Required before the session can finish without a note
            </label>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`step-instructions-${index}`}>Instructions</Label>
              <Textarea
                id={`step-instructions-${index}`}
                value={step.instructions}
                onChange={(event) => updateStep(index, { instructions: event.target.value })}
                placeholder="What should the clinician line up?"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" disabled={index === 0} onClick={() => move(index, -1)}>
                Move up
              </Button>
              <Button type="button" variant="outline" disabled={index === steps.length - 1} onClick={() => move(index, 1)}>
                Move down
              </Button>
              <Button
                type="button"
                variant="outline"
                className="col-span-2"
                disabled={steps.length === 1}
                onClick={() => setSteps((current) => current.filter((_, item) => item !== index))}
              >
                Remove photograph
              </Button>
            </div>
          </li>
        ))}
      </ol>
      <Button
        type="button"
        size="lg"
        variant="outline"
        onClick={() => setSteps((current) => [...current, emptyGuidelineStep()])}
      >
        Add a photograph
      </Button>
      <Button type="button" size="lg" disabled={pending} onClick={() => void save()}>
        {pending ? "Saving…" : "Save guideline"}
      </Button>
      {guideline ? (
        confirmRemove ? (
          <div className="flex flex-col gap-2">
            <p className="text-base leading-7">Remove {guideline.name}? New treatments will no longer offer it.</p>
            <Button type="button" size="lg" variant="outline" disabled={pending} onClick={() => void remove()}>
              Remove guideline
            </Button>
            <Button type="button" size="lg" variant="outline" onClick={() => setConfirmRemove(false)}>
              Keep guideline
            </Button>
          </div>
        ) : (
          <Button type="button" size="lg" variant="outline" onClick={() => setConfirmRemove(true)}>
            Remove
          </Button>
        )
      ) : null}
    </div>
  );

  function updateStep(index: number, patch: Partial<GuidelineStepInput>) {
    setSteps((current) => current.map((step, item) => (item === index ? { ...step, ...patch } : step)));
  }

  function move(index: number, direction: -1 | 1) {
    setSteps((current) => {
      const next = [...current];
      const target = index + direction;
      const step = next[index];
      const neighbor = next[target];
      if (!step || !neighbor) {
        return current;
      }
      next[index] = neighbor;
      next[target] = step;
      return next;
    });
  }
}
