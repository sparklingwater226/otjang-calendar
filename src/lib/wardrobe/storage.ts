import { nearestSeason } from "./dates";
import {
  DEFAULT_SEASON_STARTS,
  DEFAULT_SETTINGS,
  EMPTY_DATA,
  wardrobeDataSchema,
  type DayEntry,
  type WardrobeData,
} from "./schema";

export const STORAGE_KEY = "otjang-calendar";
export const DAMAGED_KEY = "otjang-calendar:damaged";
const VERSION = 2;

type LoadResult = { data: WardrobeData; damaged: boolean };

export function serialize(data: WardrobeData, space?: number) {
  const { items, verdicts, days, settings } = data;
  return JSON.stringify({ version: VERSION, data: { items, verdicts, days, settings } }, null, space);
}

type DataV1 = Omit<WardrobeData, "days" | "settings"> & {
  days: Record<string, Omit<DayEntry, "season">>;
};

/**
 * 버전 1에는 옵션과, 날짜마다 어느 계절 리스트에서 골랐는지가 없다. 리스트는 조합이 들어 있는
 * 계절 중 그 날짜와 가장 가까운 것으로 채운다. 내용 검사는 deserialize가 이어서 한다.
 */
function upgradeV1({ items, verdicts, days }: DataV1): WardrobeData {
  const upgraded = Object.entries(days).map(([date, entry]) => {
    const bottomSeasons = items[entry.bottomId].seasons;
    const shared = items[entry.topId].seasons.filter((s) => bottomSeasons.includes(s));
    return [date, { ...entry, season: nearestSeason(date, shared, DEFAULT_SEASON_STARTS) }];
  });
  return { items, verdicts, days: Object.fromEntries(upgraded), settings: DEFAULT_SETTINGS };
}

/** 저장 데이터와 백업 파일이 같은 형식을 쓴다. 형식이 맞지 않으면 예외를 던진다. */
export function deserialize(raw: string): WardrobeData {
  const parsed = JSON.parse(raw);
  if (parsed?.version === 1) return wardrobeDataSchema.parse(upgradeV1(parsed.data));
  if (parsed?.version !== VERSION) throw new Error("지원하지 않는 버전의 데이터예요.");
  return wardrobeDataSchema.parse(parsed.data);
}

/** 읽을 수 없는 데이터는 다음 저장 때 덮어쓰이지 않도록 따로 복사해 둔다. */
export function load(storage: Storage): LoadResult {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) return { data: EMPTY_DATA, damaged: false };
  try {
    return { data: deserialize(raw), damaged: false };
  } catch {
    storage.setItem(DAMAGED_KEY, raw);
    return { data: EMPTY_DATA, damaged: true };
  }
}

export function save(storage: Storage, data: WardrobeData) {
  storage.setItem(STORAGE_KEY, serialize(data));
}
