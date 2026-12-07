export type ComparisonMember = {
  id: string;
  beforeSessionId: string;
  afterSessionId: string;
  takenAt: string;
  cardOrder: number | null;
  equalAngles: boolean;
  treatmentId?: string | null;
};

export type ComparisonCard<T extends ComparisonMember> = {
  id: string;
  grouped: boolean;
  items: T[];
};

export function readCardOrder(value: unknown): number | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  const order = (value as { cardOrder?: unknown }).cardOrder;
  return typeof order === "number" && Number.isInteger(order) && order >= 0 && order < 100
    ? order
    : null;
}

export function readEqualAngles(value: unknown): boolean {
  return Boolean(
    value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      (value as { equalAngles?: unknown }).equalAngles === true,
  );
}

/**
 * Groups every comparison that belongs to one treatment, including photographs
 * filed with no guideline. A treatment with two or more pairs is one card.
 * The card id stays the earliest photograph. Display order follows a saved
 * clinic order when that order names every comparison once, and otherwise
 * follows the time the follow-up photographs were taken.
 *
 * Comparisons that do not name a treatment stay together when they pair the
 * same baseline session with the same follow-up. One pair stays its own card.
 * Session photograph counts are ignored: extra unpaired photographs do not
 * hide the card.
 */
export function groupComparisons<T extends ComparisonMember>(
  items: readonly T[],
  sessionPhotoCounts: ReadonlyMap<string, number> | null,
): ComparisonCard<T>[] {
  void sessionPhotoCounts;
  const buckets = new Map<string, T[]>();
  const cards: ComparisonCard<T>[] = [];
  const seenGroups = new Set<string>();

  for (const item of items) {
    const key = groupKey(item);
    const bucket = buckets.get(key) ?? [];
    if (!bucket.some((member) => member.id === item.id)) {
      bucket.push(item);
    }
    buckets.set(key, bucket);
  }

  const groupedKeys = new Set<string>();
  for (const [key, bucket] of buckets) {
    if (bucket.length >= 2 && !key.startsWith("solo:")) {
      groupedKeys.add(key);
    }
  }

  for (const item of items) {
    const key = groupKey(item);
    if (!groupedKeys.has(key)) {
      cards.push({ id: item.id, grouped: false, items: [item] });
      continue;
    }
    if (seenGroups.has(key)) {
      continue;
    }
    seenGroups.add(key);
    const members = orderForDisplay(buckets.get(key) ?? []);
    cards.push({ id: earliest(members).id, grouped: true, items: members });
  }

  return cards;
}

function groupKey(item: ComparisonMember) {
  if (item.treatmentId) {
    return `treatment:${item.treatmentId}`;
  }
  if (!item.beforeSessionId || !item.afterSessionId) {
    return `solo:${item.id}`;
  }
  return `session:${item.beforeSessionId}:${item.afterSessionId}`;
}

function orderForDisplay<T extends ComparisonMember>(items: readonly T[]): T[] {
  const members = [...items];
  if (hasCompleteOrder(members)) {
    return members.sort((a, b) => a.cardOrder! - b.cardOrder! || a.id.localeCompare(b.id));
  }
  return members.sort((a, b) => a.takenAt.localeCompare(b.takenAt) || a.id.localeCompare(b.id));
}

function hasCompleteOrder(items: readonly ComparisonMember[]): boolean {
  const orders = items.map((item) => item.cardOrder);
  if (orders.some((order) => order === null)) {
    return false;
  }
  if (new Set(orders).size !== items.length) {
    return false;
  }
  return orders.every((order) => order! >= 0 && order! < items.length);
}

function earliest<T extends ComparisonMember>(items: readonly T[]): T {
  return [...items].sort((a, b) => a.takenAt.localeCompare(b.takenAt) || a.id.localeCompare(b.id))[0];
}
