"use client";

import { useState, useSyncExternalStore } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const shareMessage =
  "Your clinic invited you to view your photographs. This link expires in 7 days.";

function subscribe() {
  return () => {};
}

export function InvitationShare({ link }: { link: string }) {
  const [notice, setNotice] = useState<string | null>(null);
  const origin = useSyncExternalStore(subscribe, () => window.location.origin, () => "");
  const canShare = useSyncExternalStore(subscribe, () => typeof navigator.share === "function", () => false);
  const absoluteLink = origin ? new URL(link, origin).href : link;

  const emailHref = `mailto:?subject=${encodeURIComponent("Your clinic invitation")}&body=${encodeURIComponent(`${shareMessage}\n\n${absoluteLink}`)}`;
  const whatsAppHref = `https://wa.me/?text=${encodeURIComponent(`${shareMessage} ${absoluteLink}`)}`;

  return (
    <div className="flex flex-col gap-2">
      <p className="text-base font-medium">Share this invitation</p>
      <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
        <Button
          type="button"
          size="lg"
          variant="outline"
          className="w-full sm:w-auto"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(absoluteLink);
              setNotice("Link copied.");
            } catch {
              setNotice("Copy the link above.");
            }
          }}
        >
          Copy link
        </Button>
        <a
          href={emailHref}
          className={cn(buttonVariants({ size: "lg", variant: "outline", className: "w-full sm:w-auto" }))}
        >
          Email
        </a>
        <a
          href={whatsAppHref}
          target="_blank"
          rel="noreferrer"
          className={cn(buttonVariants({ size: "lg", variant: "outline", className: "w-full sm:w-auto" }))}
        >
          WhatsApp
        </a>
        {canShare ? (
          <Button
            type="button"
            size="lg"
            variant="outline"
            className="w-full sm:w-auto"
            onClick={async () => {
              try {
                await navigator.share({
                  title: "Your clinic invitation",
                  text: shareMessage,
                  url: absoluteLink,
                });
                setNotice("Invitation shared.");
              } catch (error) {
                if (error instanceof DOMException && error.name === "AbortError") {
                  return;
                }
                setNotice("The invitation could not be shared.");
              }
            }}
          >
            Share
          </Button>
        ) : null}
      </div>
      {notice ? (
        <p className="text-sm text-muted-foreground" role="status">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
