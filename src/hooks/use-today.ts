import { useSyncExternalStore } from "react";
import { toDateKey } from "@/lib/wardrobe/dates";

/** 앱을 켜 둔 채 자정이 지나거나 다음 날 다시 열어도 오늘 날짜를 맞춘다. */
function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

export function useToday() {
  return useSyncExternalStore(
    subscribe,
    () => toDateKey(new Date()),
    () => "",
  );
}
