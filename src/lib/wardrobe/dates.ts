import { eachDayOfInterval, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from "date-fns";
import type { Season } from "./schema";

/** 기기의 현지 날짜를 쓴다. UTC로 바꾸면 한국의 오전 기록이 전날로 밀린다. */
export function toDateKey(date: Date) {
  return format(date, "yyyy-MM-dd");
}

export function seasonOf(date: Date): Season {
  const month = date.getMonth() + 1;
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

/** 일요일부터 시작하는 달력 칸. 앞뒤 달의 날짜로 빈칸을 채운다. */
export function monthGrid(month: Date) {
  return eachDayOfInterval({
    start: startOfWeek(startOfMonth(month)),
    end: endOfWeek(endOfMonth(month)),
  });
}
