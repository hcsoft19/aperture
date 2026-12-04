"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { removeTreatmentAction } from "@/features/patients/actions";

type RemoveTreatmentProps = {
  patientId: string;
  treatmentId: string;
  treatmentName: string;
  destination?: "capture";
};

export function RemoveTreatment({
  patientId,
  treatmentId,
  treatmentName,
  destination,
}: RemoveTreatmentProps) {
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function remove() {
    setPending(true);
    setMessage(null);
    const result = await removeTreatmentAction(patientId, treatmentId, destination);
    setPending(false);
    if (result.status === "error") {
      setMessage(result.message);
    }
  }

  if (!confirm) {
    return (
      <Button type="button" size="lg" variant="outline" className="w-full" onClick={() => setConfirm(true)}>
        Remove treatment
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-base leading-7">
        Remove {treatmentName}? It leaves the chart. A treatment with saved photographs stays.
      </p>
      {message ? <p className="text-base leading-7 text-destructive">{message}</p> : null}
      <Button type="button" size="lg" variant="outline" className="w-full" disabled={pending} onClick={() => void remove()}>
        {pending ? "Removing…" : "Remove treatment"}
      </Button>
      <Button type="button" size="lg" variant="outline" className="w-full" disabled={pending} onClick={() => setConfirm(false)}>
        Keep treatment
      </Button>
    </div>
  );
}
