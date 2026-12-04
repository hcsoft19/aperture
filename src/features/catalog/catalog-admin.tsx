"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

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
  procedure_type: "Procedure / type",
  product: "Product / drug",
  body_area: "Body area",
};

export function CatalogAdmin({
  groups,
  canManage,
}: {
  groups: Record<CatalogOptionType, CatalogOption[]>;
  canManage: boolean;
}) {
  return (
    <div className="flex flex-col gap-9">
      {catalogOptionTypes.map((type) => (
        <CatalogSection
          key={type}
          type={type}
          options={groups[type]}
          canManage={canManage}
        />
      ))}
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
  const [pending, setPending] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  async function addOption() {
    setPending(true);
    setMessage(null);
    const result = await createCatalogOption({ type, displayName: draft });
    setPending(false);
    if (result.status === "error") {
      setMessage(result.message);
      return;
    }
    setDraft("");
    router.refresh();
  }

  async function saveEdit(id: string) {
    setPending(true);
    setMessage(null);
    const result = await updateCatalogOption({ id, displayName: editValue });
    setPending(false);
    if (result?.status === "error") {
      setMessage(result.message);
      return;
    }
    setEditingId(null);
    router.refresh();
  }

  async function setActive(id: string, active: boolean) {
    setPending(true);
    setMessage(null);
    const result = active
      ? await reactivateCatalogOption(id)
      : await deactivateCatalogOption(id);
    setPending(false);
    if (result?.status === "error") {
      setMessage(result.message);
      return;
    }
    router.refresh();
  }

  return (
    <section aria-labelledby={`${type}-heading`} className="max-w-2xl">
      <h2 id={`${type}-heading`} className="text-2xl font-semibold tracking-tight">
        {label}
      </h2>
      {message ? (
        <p className="mt-3 text-base text-destructive" role="alert">
          {message}
        </p>
      ) : null}
      <form
        className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          void addOption();
        }}
      >
        <div className="flex flex-1 flex-col gap-2">
          <Label htmlFor={`${type}-new`}>New {label.toLowerCase()}</Label>
          <Input
            id={`${type}-new`}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            autoComplete="off"
          />
        </div>
        <Button type="submit" size="lg" disabled={pending || draft.trim() === ""}>
          Add
        </Button>
      </form>
      {options.length === 0 ? (
        <p className="mt-4 text-base leading-7 text-muted-foreground">
          No {label.toLowerCase()} values yet.
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {options.map((option) => (
            <li
              key={option.id}
              className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              {editingId === option.id ? (
                <form
                  className="flex w-full flex-col gap-3 sm:flex-row sm:items-end"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void saveEdit(option.id);
                  }}
                >
                  <div className="flex flex-1 flex-col gap-2">
                    <Label htmlFor={`${option.id}-name`}>{label}</Label>
                    <Input
                      id={`${option.id}-name`}
                      value={editValue}
                      onChange={(event) => setEditValue(event.target.value)}
                      autoComplete="off"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" size="lg" disabled={pending || editValue.trim() === ""}>
                      Save
                    </Button>
                    <Button type="button" size="lg" variant="outline" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <>
                  <p className={`text-base font-medium ${option.isActive ? "" : "text-muted-foreground"}`}>
                    {option.displayName}
                    {option.isActive ? null : " · removed"}
                  </p>
                  {canManage ? (
                    <div className="flex flex-wrap gap-2">
                      {option.isActive ? (
                        <>
                          <Button
                            type="button"
                            size="lg"
                            variant="outline"
                            disabled={pending}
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
                            disabled={pending}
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
                          disabled={pending}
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
    </section>
  );
}
