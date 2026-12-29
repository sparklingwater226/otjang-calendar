import { nearestSpan } from "./dates";
import { moveDay } from "./operations";
import type { DayEntry, WardrobeData } from "./schema";

type Choice = Pick<DayEntry, "topId" | "bottomId" | "season">;

/**
 * "구간 내 중복 선택 불가"가 켜져 있을 때, 같은 조합을 같은 계절 리스트에서 골라 같은 해
 * 그 계절에 쓴 다른 날짜를 찾는다. 달력 날짜의 계절은 보지 않으므로 환절기에 가을과 겨울
 * 조합을 섞어 입어도 된다.
 */
export function findRepeat(
  { days, settings }: Pick<WardrobeData, "days" | "settings">,
  date: string,
  choice: Choice,
  /** 겹침으로 보지 않을 날짜. 보통 놓으려는 날짜 자신이다. */
  except: string | null = date,
): string | null {
  if (!settings.noRepeat) return null;
  const spanStart = (day: string) =>
    nearestSpan(day, choice.season, settings.seasonStarts).start.getTime();
  const own = spanStart(date);
  const repeated = Object.keys(days)
    .sort()
    .find((other) => {
      const entry = days[other];
      return (
        other !== except &&
        entry.topId === choice.topId &&
        entry.bottomId === choice.bottomId &&
        entry.season === choice.season &&
        spanStart(other) === own
      );
    });
  return repeated ?? null;
}

/** 옮기면서 새로 생기는 겹침만 찾는다. 이미 겹쳐 있던 코디는 계속 옮길 수 있다. */
export function findRepeatAfterMove(
  data: WardrobeData,
  from: string,
  to: string,
  today: string,
): string | null {
  const moved = moveDay(data, from, to, today);
  for (const [before, after] of [[from, to], [to, from]]) {
    const entry = data.days[before];
    if (!entry || findRepeat(data, before, entry)) continue;
    const repeated = findRepeat(moved, after, entry);
    if (repeated) return repeated;
  }
  return null;
}
