import {
  CATEGORIES,
  type Category,
  type DayEntry,
  type Item,
  type Verdict,
  type WardrobeData,
} from "./schema";

export type ItemDraft = Pick<Item, "category" | "name" | "color" | "seasons">;

export function isItemUsed(data: WardrobeData, id: string) {
  return Object.values(data.days).some((day) => CATEGORIES.some((c) => day[`${c}Id`] === id));
}

/** 달력에 남은 옷은 보관하고, 아니면 관련 조합 판단까지 지운다. */
export function removeItem(data: WardrobeData, id: string): WardrobeData {
  const item = data.items[id];
  if (!item) return data;
  if (isItemUsed(data, id)) {
    return { ...data, items: { ...data.items, [id]: { ...item, archived: true } } };
  }
  const items = { ...data.items };
  delete items[id];
  const verdicts = Object.fromEntries(
    Object.entries(data.verdicts).filter(([key]) => !key.split(":").includes(id)),
  );
  return { ...data, items, verdicts };
}

export function setVerdict(data: WardrobeData, key: string, verdict: Verdict | null): WardrobeData {
  const verdicts = { ...data.verdicts };
  if (verdict) verdicts[key] = verdict;
  else delete verdicts[key];
  return { ...data, verdicts };
}

/** 이미 적어 둔 아우터, 신발, 가방, 메모는 두고 상의와 하의만 바꾼다. */
export function placePair(
  data: WardrobeData,
  date: string,
  pair: { topId: string; bottomId: string },
): WardrobeData {
  const previous = data.days[date];
  const entry: DayEntry = previous
    ? { ...previous, ...pair }
    : { ...pair, outerId: null, shoesId: null, bagId: null, status: "planned", memo: "" };
  return { ...data, days: { ...data.days, [date]: entry } };
}

/**
 * 옮길 날짜에 이미 코디가 있으면 서로 바꾼다.
 * 아직 오지 않은 날로 간 기록은 입은 옷일 수 없으므로 계획으로 돌린다.
 */
export function moveDay(
  data: WardrobeData,
  from: string,
  to: string,
  today: string,
): WardrobeData {
  const moving = data.days[from];
  if (!moving || from === to) return data;
  const settle = (entry: DayEntry, date: string): DayEntry =>
    date > today ? { ...entry, status: "planned" } : entry;
  const replaced = data.days[to];
  return putDays(data, {
    [to]: settle(moving, to),
    [from]: replaced ? settle(replaced, from) : null,
  });
}

/** 여러 날짜를 한 번에 바꾼다. null은 그 날짜를 비운다. */
export function putDays(
  data: WardrobeData,
  patch: Record<string, DayEntry | null>,
): WardrobeData {
  const days = { ...data.days };
  for (const [date, entry] of Object.entries(patch)) {
    if (entry) days[date] = entry;
    else delete days[date];
  }
  return { ...data, days };
}

export function setExtra(
  data: WardrobeData,
  date: string,
  category: Exclude<Category, "top" | "bottom">,
  id: string | null,
): WardrobeData {
  const entry = data.days[date];
  if (!entry) return data;
  return { ...data, days: { ...data.days, [date]: { ...entry, [`${category}Id`]: id } } };
}
