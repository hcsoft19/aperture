"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  Camera,
  Check,
  Images,
  LoaderCircle,
  LockKeyhole,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loadGalleryPage } from "./actions";
import {
  defaultGalleryFilters,
  galleryFiltersSchema,
  galleryPhotoTransform,
  emptyGalleryFacets,
  genderOptions,
  type GalleryFacets,
  type GalleryFilters,
  type GalleryPage,
  type GalleryResult,
} from "./models";
import {
  HomeComparisonControls,
  comparisonPlaybackStorageKey,
  useComparisonCycle,
} from "@/features/comparisons/cycle-controls";
import { ResultDialog } from "./result-dialog";

const defaults: GalleryFilters = { ...defaultGalleryFilters };

export function ClinicGallery({
  clinicName,
  initialPage,
  initialError = "",
  facets = emptyGalleryFacets,
  embedded = false,
}: {
  clinicName: string;
  initialPage: GalleryPage;
  initialError?: string;
  facets?: GalleryFacets;
  embedded?: boolean;
}) {
  const [page, setPage] = useState(initialPage);
  const [draft, setDraft] = useState(defaults);
  const [filters, setFilters] = useState(defaults);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState(initialError);
  const [continuous, setContinuous] = useState(false);
  const hasFilters = Object.entries(filters).some(
    ([key, value]) => value !== defaults[key as keyof GalleryFilters],
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const requestId = useRef(0);
  const busy = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);

  const load = useCallback(
    async (nextFilters: GalleryFilters, append: boolean) => {
      if (append && busy.current) return;
      const request = ++requestId.current;
      busy.current = true;
      setPending(true);
      setMessage("");
      try {
        const response = await loadGalleryPage({
          ...nextFilters,
          cursor: append ? page.nextCursor : null,
        });
        if (request !== requestId.current) return;
        if (response.ok) {
          setPage((current) =>
            append
              ? {
                  items: [
                    ...current.items,
                    ...response.data.items.filter(
                      (item) =>
                        !current.items.some(
                          (existing) => existing.id === item.id,
                        ),
                    ),
                  ],
                  nextCursor: response.data.nextCursor,
                  total: current.total,
                }
              : response.data,
          );
          setAnnouncement(
            `${response.data.items.length} ${append ? "more " : ""}results loaded.`,
          );
        } else {
          setMessage(response.message);
          setContinuous(false);
        }
      } catch {
        if (request === requestId.current) {
          setMessage("The gallery could not be loaded. Please try again.");
          setContinuous(false);
        }
      } finally {
        if (request === requestId.current) {
          setPending(false);
          busy.current = false;
        }
      }
    },
    [page.nextCursor],
  );

  useEffect(() => {
    if (
      !continuous ||
      !page.nextCursor ||
      pending ||
      selected ||
      message ||
      !sentinel.current ||
      typeof IntersectionObserver === "undefined"
    )
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting))
          void load(filters, true);
      },
      { rootMargin: "240px" },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [continuous, page.nextCursor, pending, selected, message, filters, load]);

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = galleryFiltersSchema.safeParse(draft);
    if (!parsed.success) {
      setMessage(parsed.error.issues[0]?.message ?? "Check the filters.");
      return;
    }
    setFilters(parsed.data);
    void load(parsed.data, false);
  }

  const Title = embedded ? "h2" : "h1";

  return (
    <div id="clinic-photographs" className="flex scroll-mt-24 flex-col gap-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-base font-medium text-primary">{clinicName}</p>
          <Title className="text-2xl font-semibold tracking-tight">Photographs</Title>
          <p className="mt-1 inline-flex items-center gap-2 text-base text-muted-foreground">
            <LockKeyhole aria-hidden="true" className="size-4" />
            Private to your clinic
          </p>
        </div>
        <Link
          href="/capture"
          className={buttonVariants({
            size: "lg",
            className: "w-full shrink-0 sm:w-auto",
          })}
        >
          <Camera aria-hidden="true" />
          New capture
        </Link>
      </header>
      <section aria-labelledby="gallery-heading">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 id="gallery-heading" className="text-xl font-medium">
            Photographs & comparisons{" "}
            <span className="ml-2 rounded-full bg-muted px-2.5 py-1 text-sm text-muted-foreground">
              {page.total}
            </span>
          </h2>
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-base text-muted-foreground">
            <input
              type="checkbox"
              checked={continuous}
              onChange={(event) => setContinuous(event.target.checked)}
              className="size-5 accent-primary"
            />
            Continuous scroll
          </label>
        </div>
        <Button
          type="button"
          size="lg"
          variant="outline"
          className="mb-4 w-full sm:w-auto"
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen((current) => !current)}
        >
          <SlidersHorizontal aria-hidden="true" />
          Search and filters
        </Button>
        {filtersOpen ? (
        <form
          onSubmit={apply}
          className="mb-6 rounded-xl border border-border bg-card p-4"
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_200px_auto]">
            <div>
              <Label htmlFor="gallery-search">
                Search treatments or patients
              </Label>
              <div className="relative mt-2">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 left-3 size-5 text-muted-foreground"
                />
                <Input
                  id="gallery-search"
                  value={draft.search}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      search: event.target.value,
                    }))
                  }
                  maxLength={80}
                  placeholder="Search the collection"
                  className="pl-10"
                />
              </div>
            </div>
            <GallerySelect
              id="gallery-category"
              label="Category"
              value={draft.category}
              options={facets.categories}
              onChange={(value) =>
                setDraft((current) => ({ ...current, category: value }))
              }
            />
            <Button
              type="submit"
              size="lg"
              variant="outline"
              className="w-full self-end sm:w-auto"
              disabled={pending}
            >
              <SlidersHorizontal aria-hidden="true" />
              Apply filters
            </Button>
          </div>
          <details className="mt-3 border-t border-border pt-1">
            <summary className="min-h-11 cursor-pointer py-3 text-base font-medium text-primary">
              More filters · procedure, product, date & gender
            </summary>
            <div className="grid gap-4 pt-3 sm:grid-cols-2 xl:grid-cols-3">
              <GallerySelect
                id="gallery-procedure"
                label="Procedure / type"
                value={draft.procedure}
                options={facets.procedures}
                onChange={(value) =>
                  setDraft((current) => ({ ...current, procedure: value }))
                }
              />
              <GallerySelect
                id="gallery-product"
                label="Product / drug"
                value={draft.product}
                options={facets.products}
                onChange={(value) =>
                  setDraft((current) => ({ ...current, product: value }))
                }
              />
              <GallerySelect
                id="gallery-body"
                label="Body area"
                value={draft.bodyArea}
                options={facets.bodyAreas}
                onChange={(value) =>
                  setDraft((current) => ({ ...current, bodyArea: value }))
                }
              />
              <div>
                <Label htmlFor="gallery-gender">
                  Patient gender (optional)
                </Label>
                <select
                  id="gallery-gender"
                  value={draft.gender}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      gender: event.target.value as GalleryFilters["gender"],
                    }))
                  }
                  className="mt-2 min-h-11 w-full rounded-lg border border-input bg-card px-3 text-base"
                >
                  <option value="">Any gender</option>
                  {genderOptions
                    .filter((option) => option.value)
                    .map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <Label htmlFor="gallery-sharing">Patient sharing</Label>
                <select
                  id="gallery-sharing"
                  value={draft.visibility}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      visibility: event.target
                        .value as GalleryFilters["visibility"],
                    }))
                  }
                  className="mt-2 min-h-11 w-full rounded-lg border border-input bg-card px-3 text-base"
                >
                  <option value="all">All sharing states</option>
                  <option value="shared">Shared</option>
                  <option value="private">Not shared</option>
                </select>
              </div>
              <div>
                <Label htmlFor="gallery-collection">Collection</Label>
                <select
                  id="gallery-collection"
                  value={draft.collection}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      collection: event.target
                        .value as GalleryFilters["collection"],
                    }))
                  }
                  className="mt-2 min-h-11 w-full rounded-lg border border-input bg-card px-3 text-base"
                >
                  <option value="all">All collections</option>
                  <option value="clinical">Clinic comparisons</option>
                  <option value="demo">Licensed reference demos</option>
                </select>
              </div>
              <div>
                <Label htmlFor="gallery-from">Uploaded from</Label>
                <Input
                  id="gallery-from"
                  type="date"
                  value={draft.uploadedFrom}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      uploadedFrom: event.target.value,
                    }))
                  }
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="gallery-to">Uploaded until</Label>
                <Input
                  id="gallery-to"
                  type="date"
                  value={draft.uploadedTo}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      uploadedTo: event.target.value,
                    }))
                  }
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="gallery-sort">Sort by</Label>
                <select
                  id="gallery-sort"
                  value={draft.sort}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      sort: event.target.value as GalleryFilters["sort"],
                    }))
                  }
                  className="mt-2 min-h-11 w-full rounded-lg border border-input bg-card px-3 text-base"
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                </select>
              </div>
            </div>
          </details>
        </form>
        ) : null}
        {hasFilters ? (
          <div className="mb-5 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <p>
              Filtered collection{" "}
              {filters.search ? `· “${filters.search}”` : ""}
              {filters.category ? ` · ${filters.category}` : ""}
            </p>
            <button
              type="button"
              onClick={() => {
                setDraft(defaults);
                setFilters(defaults);
                void load(defaults, false);
              }}
              className="min-h-11 font-medium text-primary underline underline-offset-4"
              disabled={pending}
            >
              Clear filters
            </button>
          </div>
        ) : null}
        <p className="sr-only" role="status" aria-live="polite">
          {announcement}
        </p>
        {message ? (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted p-5"
          >
            <p className="text-base">{message}</p>
            <Button
              variant="outline"
              size="lg"
              onClick={() => void load(filters, false)}
              disabled={pending}
            >
              Try again
            </Button>
          </div>
        ) : null}
        <div aria-busy={pending}>
          {page.items.length ? (
            <ul
              className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3"
              aria-label="Clinic before-and-after results"
            >
              {page.items.map((result) => (
                <li key={result.id}>
                  <ResultCard
                    result={result}
                    onOpen={() => setSelected(result.id)}
                  />
                </li>
              ))}
            </ul>
          ) : !pending && !message ? (
            <div className="rounded-2xl border border-dashed border-border bg-muted/40 px-6 py-14 text-center">
              <Images
                aria-hidden="true"
                className="mx-auto mb-4 size-9 text-primary"
              />
              <h3 className="text-xl font-medium">
                {hasFilters
                  ? "No results match these filters."
                  : "Your first result belongs here."}
              </h3>
              <p className="mx-auto mt-3 max-w-md text-base leading-7 text-muted-foreground">
                {hasFilters
                  ? "Try a different treatment or clear the filters to explore the full collection."
                  : "Finish a session and it appears here. Release controls what the patient can open. A follow-up of the same view becomes a before-and-after comparison."}
              </p>
              <Link
                href="/capture"
                className={buttonVariants({ size: "lg", className: "mt-6" })}
              >
                <Camera aria-hidden="true" />
                Open guided capture
              </Link>
            </div>
          ) : null}
          {pending ? (
            <div
              className="flex min-h-24 items-center justify-center gap-3 text-base text-muted-foreground"
              role="status"
            >
              <LoaderCircle
                aria-hidden="true"
                className="size-5 animate-spin motion-reduce:animate-none"
              />
              Loading results…
            </div>
          ) : null}
        </div>
        <div ref={sentinel} aria-hidden="true" className="h-3" />
        {page.items.length ? (
          <footer className="mt-5 flex flex-col items-center gap-3 border-t border-border pt-6">
            <p className="text-sm text-muted-foreground">
              {page.items.length} of {page.total} results
            </p>
            {page.nextCursor ? (
              <Button
                size="lg"
                variant="outline"
                onClick={() => void load(filters, true)}
                disabled={pending}
              >
                <ArrowDown aria-hidden="true" />
                Load more results
              </Button>
            ) : (
              <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <Check aria-hidden="true" className="size-4" />
                You’re up to date with this collection.
              </p>
            )}
          </footer>
        ) : null}
      </section>
      {selected ? (
        <ResultDialog
          key={selected}
          resultId={selected}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </div>
  );
}

function ResultCard({
  result,
  onOpen,
}: {
  result: GalleryResult;
  onOpen: () => void;
}) {
  const frames = result.frames ?? [];
  const cycle = useComparisonCycle(
    frames.length,
    frames.length > 1 ? comparisonPlaybackStorageKey(result.treatmentId ?? result.id) : undefined,
  );
  const frame = frames.length > 1 ? frames[cycle.index] : undefined;
  const previewId = frame?.id ?? result.id;
  const angleName = frame?.angleName ?? result.angleName;
  const alignment = frame?.alignment ?? result.alignment;

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View result: ${result.treatmentName}, ${result.patientName}`}
        className="group block w-full text-left transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="relative">
          {result.entryKind === "session" ? (
            <div className="relative aspect-[3/4] bg-muted">
              <PreviewPhoto resultId={previewId} side="before" alt={angleName} transform={galleryPhotoTransform(alignment, "before")} />
            </div>
          ) : result.isPlate ? (
            <div className="relative aspect-[3/2] overflow-hidden bg-muted">
              <PreviewPhoto
                resultId={previewId}
                side="before"
                alt={`Published before-and-after reference: ${result.treatmentName}`}
                transform={galleryPhotoTransform(alignment, "before")}
              />
            </div>
          ) : (
            <div className="relative grid grid-cols-2 gap-px bg-border">
              {([
                ["Before", "before"],
                ["After", "after"],
              ] as const).map(([label, side]) => (
                <div key={label} className="relative aspect-[3/4] overflow-hidden bg-muted">
                  <PreviewPhoto resultId={previewId} side={side} alt={`${label}: ${angleName}`} transform={galleryPhotoTransform(alignment, side)} />
                  <span className="absolute top-3 left-3 rounded-md bg-card/95 px-2.5 py-1 text-sm font-medium">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          )}
          <span className="absolute inset-x-3 bottom-3 rounded-xl bg-card/95 px-3 py-2">
            <span className="block text-base font-medium">{result.treatmentName}</span>
            <span className="block text-sm text-muted-foreground">
              {result.entryKind === "session"
                ? `Cover photograph · ${angleName}`
                : result.entryKind === "clinical"
                  ? `${result.patientName} · Before and after · ${angleName}`
                  : `${result.patientName} · ${angleName}`}
            </span>
          </span>
        </div>
        {result.sourceCredits.length ? (
          <span className="block px-3 py-2 text-sm leading-5 text-muted-foreground">
            Image: {result.sourceCredits[0].author} · {result.sourceCredits[0].license}
          </span>
        ) : null}
      </button>
      {frames.length > 1 ? (
        <div className="border-t border-border px-3 py-3">
          <HomeComparisonControls
            length={frames.length}
            index={cycle.index}
            playing={cycle.playing}
            onPrevious={() => cycle.setIndex((cycle.index - 1 + frames.length) % frames.length)}
            onNext={() => cycle.setIndex((cycle.index + 1) % frames.length)}
            onToggle={() => cycle.setPlaying((current) => !current)}
          />
        </div>
      ) : null}
    </article>
  );
}
function PreviewPhoto({
  resultId,
  side,
  alt,
  transform,
}: {
  resultId: string;
  side: string;
  alt: string;
  transform: string;
}) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <span className="flex h-full items-center justify-center px-4 text-center text-sm text-muted-foreground">
      Preview unavailable. Open result to view the photograph.
    </span>
  ) : (
    <Image
      src={`/api/gallery/previews/${resultId}?side=${side}`}
      alt={alt}
      fill
      unoptimized
      sizes="(min-width: 1024px) 360px, 90vw"
      loading="lazy"
      className="object-contain"
      style={{ transform }}
      onError={() => setFailed(true)}
    />
  );
}
function GallerySelect({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 min-h-11 w-full rounded-lg border border-input bg-card px-3 text-base"
      >
        <option value="">All</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}
