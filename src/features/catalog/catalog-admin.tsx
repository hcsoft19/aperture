"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createCatalogOption,
  deactivateCatalogOption,
  reactivateCatalogOption,
  updateCatalogOption,
} from "@/features/catalog/actions";
import {
  catalogOptionTypes,
  type CatalogOption,
  type CatalogOptionType,
} from "@/features/catalog/schemas";

const labels: Record<CatalogOptionType, string> = {
  treatment_name: "Treatment",
  category: "Category",
  procedure_type: "Procedure",
  product: "Product",
  body_area: "Body area",
};

export function CatalogAdmin({
  groups,
  canManage,
}: {
  groups: Record<CatalogOptionType, CatalogOption[]>;
  canManage: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const requested = params.get("list");
  const selected = (catalogOptionTypes as readonly string[]).includes(requested ?? "")
    ? (requested as CatalogOptionType)
    : "treatment_name";

  function choose(type: CatalogOptionType) {
    const next = new URLSearchParams(params.toString());
    next.set("list", type);
    router.replace(`/clinic/catalog?${next.toString()}`, { scroll: false });
  }

  return (
    <div className="max-w-3xl">
      <div
        role="tablist"
        aria-label="Treatment lists"
        className="flex flex-wrap gap-2"
        onKeyDown={(event) => {
          const current = catalogOptionTypes.indexOf(selected);
          if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
            return;
          }
          event.preventDefault();
          const direction = event.key === "ArrowRight" ? 1 : -1;
          const next =
            catalogOptionTypes[
              (current + direction + catalogOptionTypes.length) % catalogOptionTypes.length
            ];
          choose(next);
          document.getElementById(`catalog-tab-${next}`)?.focus();
        }}
      >
        {catalogOptionTypes.map((type) => {
          const active = groups[type].filter((option) => option.isActive).length;
          const isSelected = type === selected;
          return (
            <button
              key={type}
              id={`catalog-tab-${type}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls="catalog-panel"
              tabIndex={isSelected ? 0 : -1}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-base font-medium ${
                isSelected
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-primary"
              }`}
              onClick={() => choose(type)}
            >
              {labels[type]}
              <span className={isSelected ? "text-primary-foreground/80" : "text-muted-foreground"}>
                {active}
              </span>
            </button>
          );
        })}
      </div>
      <CatalogSection
        key={selected}
        type={selected}
        options={groups[selected]}
        canManage={canManage}
      />
    </div>
  );
}

function CatalogSection({
  type,
  options,
  canManage,
}: {
  type: CatalogOptionType;
  options: CatalogOption[];
  canManage: boolean;
}) {
  const router = useRouter();
  const label = labels[type];
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<"add" | "save" | "active" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [showRemoved, setShowRemoved] = useState(false);
  const active = options.filter((option) => option.isActive);
  const removed = options.filter((option) => !option.isActive);
  const visible = showRemoved ? [...active, ...removed] : active;

  async function addOption() {
    setPending("add");
    setMessage(null);
    const result = await createCatalogOption({ type, displayName: draft });
    setPending(null);
    if (result.status === "error") {
      setMessage(result.message);
      return;
    }
    setDraft("");
    router.refresh();
  }

  async function saveEdit(id: string) {
    setPending("save");
    setMessage(null);
    const result = await updateCatalogOption({ id, displayName: editValue });
    setPending(null);
    if (result?.status === "error") {
      setMessage(result.message);
      return;
    }
    setEditingId(null);
    router.refresh();
  }

  async function setActive(id: string, nextActive: boolean) {
    setPending("active");
    setMessage(null);
    const result = nextActive
      ? await reactivateCatalogOption(id)
      : await deactivateCatalogOption(id);
    setPending(null);
    if (result?.status === "error") {
      setMessage(result.message);
      return;
    }
    router.refresh();
  }

  return (
    <section
      id="catalog-panel"
      role="tabpanel"
      aria-labelledby={`catalog-tab-${type}`}
      className="mt-6"
    >
      <h2 className="sr-only">{label}</h2>
      {message ? (
        <p className="mb-3 text-base text-destructive" role="alert">
          {message}
        </p>
      ) : null}
      <form
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void addOption();
        }}
      >
        <Label htmlFor={`${type}-new`} className="sr-only">
          New {label.toLowerCase()}
        </Label>
        <Input
          id={`${type}-new`}
          value={draft}
          placeholder={`New ${label.toLowerCase()}`}
          onChange={(event) => setDraft(event.target.value)}
          autoComplete="off"
          className="min-w-0 flex-1"
        />
        <Button type="submit" size="lg" className="shrink-0" disabled={pending !== null || draft.trim() === ""}>
          {pending === "add" ? "Adding…" : "Add"}
        </Button>
      </form>
      {visible.length === 0 ? (
        <p className="mt-4 text-base leading-7 text-muted-foreground">
          No {label.toLowerCase()} values yet.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {visible.map((option) => (
            <li key={option.id} className="flex min-h-14 items-center gap-2 py-2">
              {editingId === option.id ? (
                <form
                  className="flex w-full min-w-0 items-center gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void saveEdit(option.id);
                  }}
                >
                  <Label htmlFor={`${option.id}-name`} className="sr-only">
                    {label}
                  </Label>
                  <Input
                    id={`${option.id}-name`}
                    value={editValue}
                    onChange={(event) => setEditValue(event.target.value)}
                    autoComplete="off"
                    autoFocus
                    className="min-w-0 flex-1"
                  />
                  <Button type="submit" size="lg" className="shrink-0" disabled={pending !== null || editValue.trim() === ""}>
                    {pending === "save" ? "Saving…" : "Save"}
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    className="shrink-0"
                    onClick={() => setEditingId(null)}
                  >
                    Cancel
                  </Button>
                </form>
              ) : (
                <>
                  <p className={`min-w-0 flex-1 text-base leading-6 ${option.isActive ? "font-medium" : "text-muted-foreground"}`}>
                    {option.displayName}
                    {option.isActive ? null : <span className="font-normal"> · removed</span>}
                  </p>
                  {canManage ? (
                    <div className="flex shrink-0 gap-2">
                      {option.isActive ? (
                        <>
                          <Button
                            type="button"
                            size="lg"
                            variant="outline"
                            disabled={pending !== null}
                            onClick={() => {
                              setEditingId(option.id);
                              setEditValue(option.displayName);
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            type="button"
                            size="lg"
                            variant="outline"
                            disabled={pending !== null}
                            onClick={() => void setActive(option.id, false)}
                          >
                            Remove
                          </Button>
                        </>
                      ) : (
                        <Button
                          type="button"
                          size="lg"
                          variant="outline"
                          disabled={pending !== null}
                          onClick={() => void setActive(option.id, true)}
                        >
                          Restore
                        </Button>
                      )}
                    </div>
                  ) : null}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {removed.length > 0 ? (
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="mt-2"
          onClick={() => setShowRemoved((current) => !current)}
        >
          {showRemoved ? "Hide removed" : `Show removed (${removed.length})`}
        </Button>
      ) : null}
    </section>
  );
}
