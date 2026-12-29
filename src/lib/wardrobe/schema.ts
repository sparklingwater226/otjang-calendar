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
  status: z.enum(["planned", "worn"]),
  memo: z.string(),
});

export const wardrobeDataSchema = z
  .object({
    items: z.record(z.string(), itemSchema),
    verdicts: z.record(z.string(), verdictSchema),
    days: z.record(calendarDate, dayEntrySchema),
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

export const EMPTY_DATA: WardrobeData = { items: {}, verdicts: {}, days: {} };
