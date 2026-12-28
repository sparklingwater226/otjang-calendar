import { EMPTY_DATA, wardrobeDataSchema, type WardrobeData } from "./schema";

export const STORAGE_KEY = "otjang-calendar";
export const DAMAGED_KEY = "otjang-calendar:damaged";
const VERSION = 1;

type LoadResult = { data: WardrobeData; damaged: boolean };

export function serialize(data: WardrobeData, space?: number) {
  const { items, verdicts, days } = data;
  return JSON.stringify({ version: VERSION, data: { items, verdicts, days } }, null, space);
}

/** 저장 데이터와 백업 파일이 같은 형식을 쓴다. 형식이 맞지 않으면 예외를 던진다. */
export function deserialize(raw: string): WardrobeData {
  const parsed = JSON.parse(raw);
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
