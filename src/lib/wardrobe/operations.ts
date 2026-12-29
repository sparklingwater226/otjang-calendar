import { dayBefore } from "./dates";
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

/**
 * 날짜에 맞게 상태를 고친다. 아직 오지 않은 날의 옷은 입은 옷일 수 없고,
 * 자동 입음 기록이 켜져 있으면 지나간 날에 놓은 옷은 입은 옷이다.
 */
function settle(data: WardrobeData, entry: DayEntry, date: string, today: string): DayEntry {
  if (date > today) return { ...entry, status: "planned" };
  if (date < today && data.settings.autoWornThrough !== null) return { ...entry, status: "worn" };
  return entry;
}

/** 이미 적어 둔 아우터, 신발, 가방, 메모는 두고 상의와 하의, 고른 계절 리스트만 바꾼다. */
export function placePair(
  data: WardrobeData,
  date: string,
  choice: Pick<DayEntry, "topId" | "bottomId" | "season">,
  today: string,
): WardrobeData {
  const previous = data.days[date];
  const entry: DayEntry = previous
    ? { ...previous, ...choice }
    : { ...choice, outerId: null, shoesId: null, bagId: null, status: "planned", memo: "" };
  return putDays(data, { [date]: settle(data, entry, date, today) });
}

/** 옮길 날짜에 이미 코디가 있으면 서로 바꾼다. */
export function moveDay(
  data: WardrobeData,
  from: string,
  to: string,
  today: string,
): WardrobeData {
  const moving = data.days[from];
  if (!moving || from === to) return data;
  const replaced = data.days[to];
  return putDays(data, {
    [to]: settle(data, moving, to, today),
    [from]: replaced ? settle(data, replaced, from, today) : null,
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

/** 기간 안에서 아직 입음으로 기록하지 않은 날짜. 양 끝을 포함한다. */
export function plannedDates(days: WardrobeData["days"], from: string, to: string) {
  return Object.keys(days).filter(
    (date) => date >= from && date <= to && days[date].status === "planned",
  );
}

export function markWorn(data: WardrobeData, dates: string[]): WardrobeData {
  return putDays(
    data,
    Object.fromEntries(dates.map((date) => [date, { ...data.days[date], status: "worn" as const }])),
  );
}

/** 자동 입음 기록을 켜면 지금까지 지나간 계획도 모두 입음으로 바꾼다. 꺼도 기록은 남는다. */
export function setAutoWorn(data: WardrobeData, on: boolean, today: string): WardrobeData {
  if (!on) return { ...data, settings: { ...data.settings, autoWornThrough: null } };
  return recordPast(data, "", today);
}

/** 자동 입음 기록이 켜져 있으면, 마지막으로 처리한 뒤에 지나간 날짜를 입음으로 바꾼다. */
export function catchUpWorn(data: WardrobeData, today: string): WardrobeData {
  const through = data.settings.autoWornThrough;
  if (through === null || through === dayBefore(today)) return data;
  return recordPast(data, through, today);
}

function recordPast(data: WardrobeData, after: string, today: string): WardrobeData {
  const yesterday = dayBefore(today);
  const dates = plannedDates(data.days, after, yesterday).filter((date) => date !== after);
  const next = markWorn(data, dates);
  return { ...next, settings: { ...next.settings, autoWornThrough: yesterday } };
}
