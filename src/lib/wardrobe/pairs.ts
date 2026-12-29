import { nearestSeason } from "./dates";
import {
  SEASONS,
  type Item,
  type Season,
  type SeasonStarts,
  type Verdict,
  type WardrobeData,
} from "./schema";

export type Pair = {
  key: string;
  top: Item;
  bottom: Item;
  /** 상의와 하의를 함께 입을 수 있는 계절 */
  seasons: Season[];
  verdict: Verdict | null;
};

export function pairKey(topId: string, bottomId: string) {
  return `${topId}:${bottomId}`;
}

/** 전체 목록에서 골랐다면, 조합이 들어 있는 계절 중 날짜와 가장 가까운 리스트에서 고른 것으로 본다. */
export function chooseFrom(
  list: Season | "all",
  pair: Pair,
  date: string,
  starts: SeasonStarts,
) {
  return {
    topId: pair.top.id,
    bottomId: pair.bottom.id,
    season: list === "all" ? nearestSeason(date, pair.seasons, starts) : list,
  };
}

/**
 * 조합 pool은 저장하지 않고 옷장에서 계산한다. 그래서 옷을 추가하거나 계절을
 * 바꾸면 pool이 바로 맞춰지고, 이미 고르거나 뺀 판단은 그대로 남는다.
 */
export function buildPairs({ items, verdicts }: Pick<WardrobeData, "items" | "verdicts">): Pair[] {
  const active = Object.values(items)
    .filter((item) => !item.archived)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const tops = active.filter((item) => item.category === "top");
  const bottoms = active.filter((item) => item.category === "bottom");

  return tops.flatMap((top) =>
    bottoms.flatMap((bottom) => {
      const seasons = SEASONS.filter((s) => top.seasons.includes(s) && bottom.seasons.includes(s));
      if (seasons.length === 0) return [];
      const key = pairKey(top.id, bottom.id);
      return [{ key, top, bottom, seasons, verdict: verdicts[key] ?? null }];
    }),
  );
}
