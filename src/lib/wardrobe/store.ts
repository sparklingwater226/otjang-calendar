"use client";

import { create } from "zustand";
import {
  catchUpWorn,
  markWorn,
  moveDay,
  placePair,
  putDays,
  removeItem,
  setAutoWorn,
  setExtra,
  setVerdict,
  type ItemDraft,
} from "./operations";
import {
  EMPTY_DATA,
  type Category,
  type DayEntry,
  type Settings,
  type Verdict,
  type WardrobeData,
} from "./schema";
import { STORAGE_KEY, load, save } from "./storage";

type Problem = "damaged" | "unreadable" | "not-saved";

type WardrobeStore = WardrobeData & {
  ready: boolean;
  problem: Problem | null;
  /** 브라우저 저장소를 읽고, 다른 탭의 변경도 따라간다. 정리 함수를 돌려준다. */
  connect: () => () => void;
  addItem: (draft: ItemDraft) => void;
  updateItem: (id: string, draft: ItemDraft) => void;
  removeItem: (id: string) => void;
  restoreItem: (id: string) => void;
  setVerdict: (key: string, verdict: Verdict | null) => void;
  placePair: (
    date: string,
    choice: Pick<DayEntry, "topId" | "bottomId" | "season">,
    today: string,
  ) => void;
  moveDay: (from: string, to: string, today: string) => void;
  setExtra: (date: string, category: Exclude<Category, "top" | "bottom">, id: string | null) => void;
  updateDay: (date: string, patch: Partial<Pick<DayEntry, "status" | "memo">>) => void;
  putDays: (patch: Record<string, DayEntry | null>) => void;
  markWorn: (dates: string[]) => void;
  updateSettings: (patch: Partial<Pick<Settings, "noRepeat" | "seasonStarts">>) => void;
  setAutoWorn: (on: boolean, today: string) => void;
  /** 날짜가 바뀌었을 때 지나간 계획을 자동으로 입음 처리한다. 할 일이 없으면 저장하지 않는다. */
  catchUpWorn: (today: string) => void;
  replaceAll: (data: WardrobeData) => void;
};

export function dataOf({ items, verdicts, days, settings }: WardrobeData): WardrobeData {
  return { items, verdicts, days, settings };
}

export const useWardrobe = create<WardrobeStore>()((set, get) => {
  /** 모든 변경은 여기를 지나 저장된다. 서버를 붙일 때 바꿀 곳도 여기와 connect뿐이다. */
  function commit(next: WardrobeData) {
    let problem: Problem | null = null;
    try {
      save(window.localStorage, next);
    } catch {
      problem = "not-saved";
    }
    set({ ...dataOf(next), problem });
  }

  function read() {
    try {
      const { data, damaged } = load(window.localStorage);
      set({ ...data, ready: true, problem: damaged ? "damaged" : null });
    } catch {
      set({ ready: true, problem: "unreadable" });
    }
  }

  return {
    ...EMPTY_DATA,
    ready: false,
    problem: null,

    connect: () => {
      read();
      const onStorage = (event: StorageEvent) => {
        if (event.key === STORAGE_KEY || event.key === null) read();
      };
      window.addEventListener("storage", onStorage);
      return () => window.removeEventListener("storage", onStorage);
    },

    addItem: (draft) => {
      const id = newId();
      const item = { ...draft, id, archived: false, createdAt: new Date().toISOString() };
      commit({ ...get(), items: { ...get().items, [id]: item } });
    },
    updateItem: (id, draft) => {
      const item = get().items[id];
      if (item) commit({ ...get(), items: { ...get().items, [id]: { ...item, ...draft } } });
    },
    removeItem: (id) => commit(removeItem(get(), id)),
    restoreItem: (id) => {
      const item = get().items[id];
      if (item) commit({ ...get(), items: { ...get().items, [id]: { ...item, archived: false } } });
    },
    setVerdict: (key, verdict) => commit(setVerdict(get(), key, verdict)),
    placePair: (date, choice, today) => commit(placePair(get(), date, choice, today)),
    moveDay: (from, to, today) => commit(moveDay(get(), from, to, today)),
    setExtra: (date, category, id) => commit(setExtra(get(), date, category, id)),
    updateDay: (date, patch) => {
      const entry = get().days[date];
      if (entry) commit({ ...get(), days: { ...get().days, [date]: { ...entry, ...patch } } });
    },
    putDays: (patch) => commit(putDays(get(), patch)),
    markWorn: (dates) => commit(markWorn(get(), dates)),
    updateSettings: (patch) => commit({ ...get(), settings: { ...get().settings, ...patch } }),
    setAutoWorn: (on, today) => commit(setAutoWorn(get(), on, today)),
    catchUpWorn: (today) => {
      const data = get();
      const next = catchUpWorn(data, today);
      if (next !== data) commit(next);
    },
    replaceAll: commit,
  };
});

/** randomUUID는 https에서만 있어서, 같은 와이파이의 폰으로 개발 서버를 열면 쓸 수 없다. */
function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
