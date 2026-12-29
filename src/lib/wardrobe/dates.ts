import {
  addDays,
  differenceInCalendarDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { SEASONS, type Season, type SeasonStarts } from "./schema";

/** 기기의 현지 날짜를 쓴다. UTC로 바꾸면 한국의 오전 기록이 전날로 밀린다. */
export function toDateKey(date: Date) {
  return format(date, "yyyy-MM-dd");
}

export function dayBefore(date: string) {
  return toDateKey(addDays(parseISO(date), -1));
}

/** 달력 날짜로 본 계절. 어느 계절 리스트에서 골랐는지(DayEntry.season)와는 다를 수 있다. */
export function seasonOf(date: Date, starts: SeasonStarts): Season {
  const day = format(date, "MM-dd");
  const latestFirst = [...SEASONS].sort((a, b) => starts[b].localeCompare(starts[a]));
  // 그해 첫 계절이 시작하기 전이면, 지난해 마지막에 시작한 계절이 이어지는 중이다.
  return latestFirst.find((season) => starts[season] <= day) ?? latestFirst[0];
}

export type SeasonSpan = { start: Date; end: Date };

/** 그해에 시작하는 계절의 기간. 끝은 다음 계절이 시작하기 전날이라 해를 넘길 수 있다. */
export function seasonSpan(season: Season, year: number, starts: SeasonStarts): SeasonSpan {
  const next = SEASONS[(SEASONS.indexOf(season) + 1) % SEASONS.length];
  const nextYear = starts[next] > starts[season] ? year : year + 1;
  return {
    start: parseISO(`${year}-${starts[season]}`),
    end: addDays(parseISO(`${nextYear}-${starts[next]}`), -1),
  };
}

function daysAway(date: Date, { start, end }: SeasonSpan) {
  return Math.max(0, differenceInCalendarDays(start, date), differenceInCalendarDays(date, end));
}

/**
 * 날짜에서 가장 가까운 그 계절의 기간. 11월 19일에 입은 겨울 조합은 곧 시작할 겨울에,
 * 3월에 입은 겨울 조합은 막 끝난 겨울에 속한다.
 */
export function nearestSpan(date: string, season: Season, starts: SeasonStarts): SeasonSpan {
  const day = parseISO(date);
  const year = day.getFullYear();
  return [year - 1, year, year + 1]
    .map((y) => seasonSpan(season, y, starts))
    .reduce((best, span) => (daysAway(day, span) < daysAway(day, best) ? span : best));
}

/** 조합이 들어 있는 계절 리스트 중 날짜와 가장 가까운 것. */
export function nearestSeason(date: string, seasons: Season[], starts: SeasonStarts): Season {
  const day = parseISO(date);
  if (seasons.length === 0) return seasonOf(day, starts);
  const away = (season: Season) => daysAway(day, nearestSpan(date, season, starts));
  return seasons.reduce((best, season) => (away(season) < away(best) ? season : best));
}

/** 일요일부터 시작하는 달력 칸. 앞뒤 달의 날짜로 빈칸을 채운다. */
export function monthGrid(month: Date) {
  return eachDayOfInterval({
    start: startOfWeek(startOfMonth(month)),
    end: endOfWeek(endOfMonth(month)),
  });
}
