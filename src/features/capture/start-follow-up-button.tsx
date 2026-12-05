"use client";

import { unstable_rethrow } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { startFollowUpFromTreatmentAction } from "@/features/capture/actions";

export function StartFollowUpButton({
  treatmentId,
  label,
}: {
  treatmentId: string;
  label: string;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="mt-4 flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        setPending(true);
        setMessage(null);
        void startFollowUpFromTreatmentAction({ treatmentId })
          .then((result) => {
            if (result?.status === "error") {
              setMessage(result.message);
              setPending(false);
            }
          })
          .catch((error: unknown) => {
            unstable_rethrow(error);
            setMessage("The follow-up could not be started.");
            setPending(false);
          });
      }}
    >
      {message ? (
        <p className="text-base text-destructive" role="alert">
          {message}
        </p>
      ) : null}
      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending}>
        {pending ? "Starting…" : label}
      </Button>
    </form>
  );
}
