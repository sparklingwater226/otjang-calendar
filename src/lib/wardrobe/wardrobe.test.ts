import { describe, expect, it } from "vitest";
import { monthGrid, nearestSpan, seasonOf, toDateKey } from "./dates";
import {
  catchUpWorn,
  moveDay,
  placePair,
  putDays,
  removeItem,
  setAutoWorn,
  setExtra,
  setVerdict,
} from "./operations";
import { buildPairs, chooseFrom, pairKey } from "./pairs";
import { findRepeat, findRepeatAfterMove } from "./repeats";
import {
  DEFAULT_SEASON_STARTS,
  EMPTY_DATA,
  inSeasonOrder,
  type Category,
  type Item,
  type Season,
  type WardrobeData,
} from "./schema";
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
const today = "2026-12-28";
const knitJeans = { topId: "knit", bottomId: "jeans", season: "winter" } as const;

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
    const next = removeItem(placePair(data, "2026-12-28", knitJeans, today), "knit");
    expect(next.items.knit.archived).toBe(true);
    expect(next.days["2026-12-28"].topId).toBe("knit");
    expect(buildPairs(next).some((p) => p.top.id === "knit")).toBe(false);
  });
});

describe("날짜 배치", () => {
  it("조합을 바꿔도 아우터는 남는다", () => {
    let next = setExtra(placePair(data, "2026-12-28", knitJeans, today), "2026-12-28", "outer", "coat");
    next = placePair(next, "2026-12-28", { topId: "tee", bottomId: "jeans", season: "spring" }, today);
    expect(next.days["2026-12-28"]).toMatchObject({ topId: "tee", outerId: "coat" });
  });

  it("빈 날짜로 옮기고, 찬 날짜와는 서로 바꾼다", () => {
    const one = placePair(data, "2026-12-28", knitJeans, today);
    expect(Object.keys(moveDay(one, "2026-12-28", "2026-12-29", today).days)).toEqual(["2026-12-29"]);
    const two = placePair(one, "2026-12-29", { topId: "tee", bottomId: "shorts", season: "summer" }, today);
    const swapped = moveDay(two, "2026-12-28", "2026-12-29", today);
    expect(swapped.days["2026-12-28"].topId).toBe("tee");
    expect(swapped.days["2026-12-29"].topId).toBe("knit");
  });

  it("입은 기록을 앞날로 옮기면 계획이 된다", () => {
    const placed = placePair(data, today, knitJeans, today);
    const worn = putDays(placed, { [today]: { ...placed.days[today], status: "worn" } });
    expect(moveDay(worn, today, "2026-12-29", today).days["2026-12-29"].status).toBe("planned");
    expect(moveDay(worn, today, "2026-12-27", today).days["2026-12-27"].status).toBe("worn");
  });
});

describe("중복 선택 불가", () => {
  const strict = { ...data, settings: { ...data.settings, noRepeat: true } };
  const autumn = { ...knitJeans, season: "autumn" } as const;
  const worn = placePair(strict, "2026-11-19", knitJeans, today);

  it("11월에 입은 겨울 조합은 해를 넘긴 같은 겨울에 다시 쓸 수 없고, 다음 겨울에는 쓸 수 있다", () => {
    expect(findRepeat(worn, "2027-02-10", knitJeans)).toBe("2026-11-19");
    expect(findRepeat(worn, "2027-03-05", knitJeans)).toBe("2026-11-19");
    expect(findRepeat(worn, "2027-12-10", knitJeans)).toBeNull();
    expect(findRepeat(worn, "2026-02-10", knitJeans)).toBeNull();
  });

  it("같은 조합도 다른 계절 리스트에서 고르면 따로 센다", () => {
    expect(findRepeat(worn, "2026-11-20", autumn)).toBeNull();
  });

  it("그날 자신은 겹침이 아니고, 옵션을 끄면 검사하지 않는다", () => {
    expect(findRepeat(worn, "2026-11-19", knitJeans)).toBeNull();
    expect(findRepeat({ ...worn, settings: data.settings }, "2026-12-10", knitJeans)).toBeNull();
  });

  it("다른 해로 옮겨 새로 겹치면 막고, 이미 겹쳐 있던 날은 옮길 수 있다", () => {
    const nextWinter = placePair(worn, "2027-12-10", knitJeans, today);
    expect(findRepeatAfterMove(nextWinter, "2027-12-10", "2027-01-10", today)).toBe("2026-11-19");
    expect(findRepeatAfterMove(nextWinter, "2027-12-10", "2027-12-11", today)).toBeNull();
    const overlapping = placePair(worn, "2027-01-10", knitJeans, today);
    expect(findRepeatAfterMove(overlapping, "2027-01-10", "2027-01-11", today)).toBeNull();
  });

  it("전체 목록에서 고르면 날짜와 가까운 계절 리스트로 기록한다", () => {
    const [pair] = buildPairs(data);
    const from = (list: Season | "all", date: string) =>
      chooseFrom(list, pair, date, DEFAULT_SEASON_STARTS).season;
    expect(from("all", "2026-11-19")).toBe("autumn");
    expect(from("all", "2027-04-01")).toBe("winter");
    expect(from("winter", "2026-11-19")).toBe("winter");
  });
});

describe("자동 입음 기록", () => {
  let planned = placePair(data, "2026-12-20", knitJeans, today);
  planned = placePair(planned, today, knitJeans, today);
  const statuses = (d: WardrobeData) => Object.values(d.days).map((day) => day.status);

  it("켜면 지나간 계획만 입음으로 바꾸고, 꺼도 기록은 남는다", () => {
    const on = setAutoWorn(planned, true, today);
    expect(statuses(on)).toEqual(["worn", "planned"]);
    expect(statuses(setAutoWorn(on, false, today))).toEqual(["worn", "planned"]);
  });

  it("날이 바뀌면 새로 지나간 날만 처리하고, 직접 되돌린 날은 그대로 둔다", () => {
    const on = setAutoWorn(planned, true, today);
    const undone = putDays(on, { "2026-12-20": { ...on.days["2026-12-20"], status: "planned" } });
    expect(catchUpWorn(undone, today)).toBe(undone);
    expect(statuses(catchUpWorn(undone, "2026-12-29"))).toEqual(["planned", "worn"]);
  });

  it("켜져 있을 때 지나간 날에 놓으면 바로 입음이 된다", () => {
    const on = setAutoWorn(data, true, today);
    expect(placePair(on, "2026-12-01", knitJeans, today).days["2026-12-01"].status).toBe("worn");
    expect(placePair(on, today, knitJeans, today).days[today].status).toBe("planned");
  });

  it("꺼져 있으면 아무것도 바꾸지 않는다", () => {
    expect(catchUpWorn(planned, "2027-01-01")).toBe(planned);
  });
});

describe("저장과 백업", () => {
  const filled = setVerdict(placePair(data, "2026-12-28", knitJeans, today), "tee:shorts", "culled");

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

  it("옵션이 없던 버전 1 데이터를 기록을 지키며 올린다", () => {
    const { items, verdicts, days } = placePair(filled, "2026-10-05", knitJeans, today);
    const oldDays = JSON.parse(JSON.stringify(days, (key, value) => (key === "season" ? undefined : value)));
    const raw = JSON.stringify({ version: 1, data: { items, verdicts, days: oldDays } });
    const { data: upgraded, damaged } = load(memoryStorage({ [STORAGE_KEY]: raw }));
    expect(damaged).toBe(false);
    expect(upgraded).toMatchObject({ items, verdicts, days: oldDays, settings: EMPTY_DATA.settings });
    expect(upgraded.days["2026-12-28"].season).toBe("winter");
    expect(upgraded.days["2026-10-05"].season).toBe("autumn");
  });

  it("없는 옷을 가리키거나 버전이 다른 백업은 거절한다", () => {
    expect(() => deserialize(serialize({ ...filled, items: {} }))).toThrow();
    expect(() => deserialize('{"version":99,"data":{}}')).toThrow();
  });
});

describe("날짜", () => {
  it("현지 날짜와 계절을 쓴다", () => {
    expect(toDateKey(new Date(2026, 11, 28, 0, 5))).toBe("2026-12-28");
    expect([1, 4, 7, 10, 12].map((m) => seasonOf(new Date(2026, m - 1, 1), DEFAULT_SEASON_STARTS))).toEqual([
      "winter", "spring", "summer", "autumn", "winter",
    ]);
  });

  it("바꾼 계절 기간을 따르고, 순서가 뒤바뀐 기간은 거절한다", () => {
    const starts = { ...DEFAULT_SEASON_STARTS, winter: "11-15" };
    expect(seasonOf(new Date(2026, 10, 14), starts)).toBe("autumn");
    expect(seasonOf(new Date(2026, 10, 15), starts)).toBe("winter");
    const { start, end } = nearestSpan("2028-01-01", "winter", starts);
    expect([toDateKey(start), toDateKey(end)]).toEqual(["2027-11-15", "2028-02-29"]);
    expect(inSeasonOrder({ ...starts, winter: "01-10" })).toBe(true);
    expect(inSeasonOrder({ ...starts, summer: "10-01" })).toBe(false);
    expect(inSeasonOrder({ ...starts, summer: "09-01" })).toBe(false);
  });

  it("달력을 일요일부터 온전한 주로 채운다", () => {
    const grid = monthGrid(new Date(2026, 11, 1));
    expect(toDateKey(grid[0])).toBe("2026-11-29");
    expect(toDateKey(grid.at(-1)!)).toBe("2027-01-02");
  });
});
