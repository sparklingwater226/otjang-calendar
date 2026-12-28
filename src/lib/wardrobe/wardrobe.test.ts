import { describe, expect, it } from "vitest";
import { monthGrid, seasonOf, toDateKey } from "./dates";
import { moveDay, placePair, putDays, removeItem, setExtra, setVerdict } from "./operations";
import { buildPairs, pairKey } from "./pairs";
import { EMPTY_DATA, type Category, type Item, type Season, type WardrobeData } from "./schema";
import { DAMAGED_KEY, STORAGE_KEY, deserialize, load, save, serialize } from "./storage";

function item(id: string, category: Category, seasons: Season[]): Item {
  return { id, category, name: id, color: "#112233", seasons, archived: false, createdAt: id };
}

const data: WardrobeData = {
  ...EMPTY_DATA,
  items: {
    knit: item("knit", "top", ["autumn", "winter"]),
    tee: item("tee", "top", ["spring", "summer"]),
    jeans: item("jeans", "bottom", ["spring", "autumn", "winter"]),
    shorts: item("shorts", "bottom", ["summer"]),
    coat: item("coat", "outer", ["winter"]),
  },
};
const knitJeans = { topId: "knit", bottomId: "jeans" };

function memoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
  } as unknown as Storage;
}

describe("조합 pool", () => {
  it("계절이 겹치는 상의와 하의만 묶는다", () => {
    expect(buildPairs(data).map((p) => [p.key, p.seasons])).toEqual([
      ["knit:jeans", ["autumn", "winter"]],
      ["tee:jeans", ["spring"]],
      ["tee:shorts", ["summer"]],
    ]);
  });

  it("고르거나 뺀 판단을 붙이고, 되돌리면 지운다", () => {
    const key = pairKey("knit", "jeans");
    const staged = setVerdict(data, key, "staged");
    expect(buildPairs(staged)[0].verdict).toBe("staged");
    expect(setVerdict(staged, key, null).verdicts).toEqual({});
  });
});

describe("옷 지우기", () => {
  it("쓰지 않은 옷은 조합 판단과 함께 지운다", () => {
    const next = removeItem(setVerdict(data, "knit:jeans", "staged"), "knit");
    expect(next.items.knit).toBeUndefined();
    expect(next.verdicts).toEqual({});
  });

  it("달력에 남은 옷은 보관하고 pool에서만 뺀다", () => {
    const next = removeItem(placePair(data, "2026-12-28", knitJeans), "knit");
    expect(next.items.knit.archived).toBe(true);
    expect(next.days["2026-12-28"].topId).toBe("knit");
    expect(buildPairs(next).some((p) => p.top.id === "knit")).toBe(false);
  });
});

describe("날짜 배치", () => {
  const today = "2026-12-28";

  it("조합을 바꿔도 아우터는 남는다", () => {
    let next = setExtra(placePair(data, "2026-12-28", knitJeans), "2026-12-28", "outer", "coat");
    next = placePair(next, "2026-12-28", { topId: "tee", bottomId: "jeans" });
    expect(next.days["2026-12-28"]).toMatchObject({ topId: "tee", outerId: "coat" });
  });

  it("빈 날짜로 옮기고, 찬 날짜와는 서로 바꾼다", () => {
    const one = placePair(data, "2026-12-28", knitJeans);
    expect(Object.keys(moveDay(one, "2026-12-28", "2026-12-29", today).days)).toEqual(["2026-12-29"]);
    const two = placePair(one, "2026-12-29", { topId: "tee", bottomId: "shorts" });
    const swapped = moveDay(two, "2026-12-28", "2026-12-29", today);
    expect(swapped.days["2026-12-28"].topId).toBe("tee");
    expect(swapped.days["2026-12-29"].topId).toBe("knit");
  });

  it("입은 기록을 앞날로 옮기면 계획이 된다", () => {
    const placed = placePair(data, today, knitJeans);
    const worn = putDays(placed, { [today]: { ...placed.days[today], status: "worn" } });
    expect(moveDay(worn, today, "2026-12-29", today).days["2026-12-29"].status).toBe("planned");
    expect(moveDay(worn, today, "2026-12-27", today).days["2026-12-27"].status).toBe("worn");
  });
});

describe("저장과 백업", () => {
  const filled = setVerdict(placePair(data, "2026-12-28", knitJeans), "tee:shorts", "culled");

  it("저장한 그대로 다시 읽는다", () => {
    const storage = memoryStorage();
    save(storage, filled);
    expect(load(storage)).toEqual({ data: filled, damaged: false });
  });

  it("깨진 데이터는 복사해 두고 빈 옷장으로 시작한다", () => {
    const storage = memoryStorage({ [STORAGE_KEY]: "{oops" });
    expect(load(storage)).toEqual({ data: EMPTY_DATA, damaged: true });
    expect(storage.getItem(DAMAGED_KEY)).toBe("{oops");
  });

  it("없는 옷을 가리키거나 버전이 다른 백업은 거절한다", () => {
    expect(() => deserialize(serialize({ ...filled, items: {} }))).toThrow();
    expect(() => deserialize('{"version":99,"data":{}}')).toThrow();
  });
});

describe("날짜", () => {
  it("현지 날짜와 계절을 쓴다", () => {
    expect(toDateKey(new Date(2026, 11, 28, 0, 5))).toBe("2026-12-28");
    expect([1, 4, 7, 10, 12].map((m) => seasonOf(new Date(2026, m - 1, 1)))).toEqual([
      "winter", "spring", "summer", "autumn", "winter",
    ]);
  });

  it("달력을 일요일부터 온전한 주로 채운다", () => {
    const grid = monthGrid(new Date(2026, 11, 1));
    expect(toDateKey(grid[0])).toBe("2026-11-29");
    expect(toDateKey(grid.at(-1)!)).toBe("2027-01-02");
  });
});
