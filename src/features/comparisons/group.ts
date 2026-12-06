export type ComparisonMember = {
  id: string;
  beforeSessionId: string;
  afterSessionId: string;
  takenAt: string;
  cardOrder: number | null;
  equalAngles: boolean;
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
 * Groups comparisons that pair one baseline session with one follow-up when
 * both sessions have the same number of photographs and every photograph is
 * paired. The card id stays the earliest photograph. Display order follows a
 * saved clinic order when that order names every comparison once, and
 * otherwise follows the time the follow-up photographs were taken.
 *
 * Pass null counts when the viewer cannot count every photograph. Grouping
 * then uses the equalAngles mark written when the follow-up was completed.
 */
export function groupComparisons<T extends ComparisonMember>(
  items: readonly T[],
  sessionPhotoCounts: ReadonlyMap<string, number> | null,
): ComparisonCard<T>[] {
  const buckets = new Map<string, T[]>();
  const cards: ComparisonCard<T>[] = [];
  const seenGroups = new Set<string>();

  for (const item of items) {
    if (!item.beforeSessionId || !item.afterSessionId) {
      continue;
    }
    const key = `${item.beforeSessionId}:${item.afterSessionId}`;
    const bucket = buckets.get(key) ?? [];
    if (!bucket.some((member) => member.id === item.id)) {
      bucket.push(item);
    }
    buckets.set(key, bucket);
  }

  const groupedKeys = new Set<string>();
  for (const [key, bucket] of buckets) {
    if (shouldGroup(bucket, sessionPhotoCounts)) {
      groupedKeys.add(key);
    }
  }

  for (const item of items) {
    if (!item.beforeSessionId || !item.afterSessionId) {
      cards.push({ id: item.id, grouped: false, items: [item] });
      continue;
    }
    const key = `${item.beforeSessionId}:${item.afterSessionId}`;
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

function shouldGroup<T extends ComparisonMember>(
  bucket: readonly T[],
  sessionPhotoCounts: ReadonlyMap<string, number> | null,
): boolean {
  if (bucket.length < 2) {
    return false;
  }
  const before = sessionPhotoCounts?.get(bucket[0].beforeSessionId);
  const after = sessionPhotoCounts?.get(bucket[0].afterSessionId);
  if (before !== undefined && after !== undefined) {
    return before === after && before === bucket.length && before > 1;
  }
  return bucket.every((item) => item.equalAngles);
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
