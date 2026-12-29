import { z } from "zod";

export const CATEGORIES = ["top", "bottom", "outer", "shoes", "bag"] as const;
export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;

export const categorySchema = z.enum(CATEGORIES);
export const seasonSchema = z.enum(SEASONS);

export const itemSchema = z.object({
  id: z.string().min(1),
  category: categorySchema,
  name: z.string().trim().min(1),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  seasons: z.array(seasonSchema).min(1),
  /** 기록에 남아 있어 지울 수 없는 옷은 보관 상태로 바꿔 새 조합에서만 뺀다. */
  archived: z.boolean(),
  createdAt: z.string(),
});

/** 판단하지 않은 조합은 저장하지 않는다. */
export const verdictSchema = z.enum(["staged", "culled"]);

const calendarDate = z.iso.date();

export const dayEntrySchema = z.object({
  topId: z.string(),
  bottomId: z.string(),
  outerId: z.string().nullable(),
  shoesId: z.string().nullable(),
  bagId: z.string().nullable(),
  /** 조합을 고른 계절 리스트. 환절기에는 달력 날짜의 계절과 다를 수 있다. */
  season: seasonSchema,
  status: z.enum(["planned", "worn"]),
  memo: z.string(),
});

/** 해마다 되풀이되는 "MM-dd" 날짜. 평년에 없는 2월 29일은 받지 않는다. */
const yearlyDate = z
  .string()
  .regex(/^\d{2}-\d{2}$/)
  .refine((day) => z.iso.date().safeParse(`2025-${day}`).success);

/** 봄, 여름, 가을, 겨울이 이 순서로 한 해를 한 바퀴 돌아야 한다. */
export function inSeasonOrder(starts: SeasonStarts) {
  const days = SEASONS.map((season) => starts[season]);
  return days.filter((day, i) => day >= days[(i + 1) % days.length]).length === 1;
}

/** 계절마다 시작하는 날만 정한다. 다음 계절이 시작하기 전날까지 이어져 빈 날이 생기지 않는다. */
export const seasonStartsSchema = z.record(seasonSchema, yearlyDate);

export const settingsSchema = z.object({
  noRepeat: z.boolean(),
  /**
   * 지나간 날짜를 어디까지 자동으로 입음 처리했는지. null이면 기능이 꺼져 있다.
   * 처리한 날짜는 다시 보지 않으므로, 사용자가 직접 계획으로 되돌린 날은 그대로 남는다.
   */
  autoWornThrough: calendarDate.nullable(),
  seasonStarts: seasonStartsSchema.refine(inSeasonOrder, "계절 순서가 맞지 않아요."),
});

export const wardrobeDataSchema = z
  .object({
    items: z.record(z.string(), itemSchema),
    verdicts: z.record(z.string(), verdictSchema),
    days: z.record(calendarDate, dayEntrySchema),
    settings: settingsSchema,
  })
  .superRefine((data, ctx) => {
    for (const [id, item] of Object.entries(data.items)) {
      if (item.id !== id) {
        ctx.addIssue({ code: "custom", path: ["items", id], message: "옷 id가 서로 달라요." });
      }
    }
    for (const [date, entry] of Object.entries(data.days)) {
      for (const category of CATEGORIES) {
        const id = entry[`${category}Id`];
        if (id !== null && data.items[id]?.category !== category) {
          ctx.addIssue({
            code: "custom",
            path: ["days", date, `${category}Id`],
            message: "옷장에 없는 옷이 기록되어 있어요.",
          });
        }
      }
    }
  });

export type Category = z.infer<typeof categorySchema>;
export type Season = z.infer<typeof seasonSchema>;
export type Item = z.infer<typeof itemSchema>;
export type Verdict = z.infer<typeof verdictSchema>;
export type DayEntry = z.infer<typeof dayEntrySchema>;
export type SeasonStarts = z.infer<typeof seasonStartsSchema>;
export type Settings = z.infer<typeof settingsSchema>;
export type WardrobeData = z.infer<typeof wardrobeDataSchema>;

export const CATEGORY_LABEL: Record<Category, string> = {
  top: "상의",
  bottom: "하의",
  outer: "아우터",
  shoes: "신발",
  bag: "가방",
};

export const SEASON_LABEL: Record<Season, string> = {
  spring: "봄",
  summer: "여름",
  autumn: "가을",
  winter: "겨울",
};

export const DEFAULT_SEASON_STARTS: SeasonStarts = {
  spring: "03-01",
  summer: "06-01",
  autumn: "09-01",
  winter: "12-01",
};

export const DEFAULT_SETTINGS: Settings = {
  noRepeat: false,
  autoWornThrough: null,
  seasonStarts: DEFAULT_SEASON_STARTS,
};

export const EMPTY_DATA: WardrobeData = {
  items: {},
  verdicts: {},
  days: {},
  settings: DEFAULT_SETTINGS,
};
