"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { Check, TriangleAlert } from "lucide-react";
import { Garment, PairArt } from "@/components/wardrobe/garment";
import { SEASON_COLOR } from "@/components/wardrobe/season-toggle";
import { cn } from "@/lib/utils";
import { SEASON_LABEL, type DayEntry, type Item, type Season } from "@/lib/wardrobe/schema";
import type { DragSource } from "./calendar-screen";

type Props = {
  date: string;
  label: string;
  entry: DayEntry | undefined;
  items: Record<string, Item>;
  /** 달력 날짜로 본 계절 */
  season: Season;
  /** 아직 입지 않았는데 같은 계절의 다른 날과 조합이 겹친다. */
  repeated: boolean;
  today: boolean;
  outside: boolean;
  /** 조합을 고른 뒤 놓을 날짜를 기다리는 중 */
  inviting: boolean;
  onClick: () => void;
};

export function DayCell({ date, label, entry, items, season, repeated, today, outside, inviting, onClick }: Props) {
  const source: DragSource = { type: "day", date };
  const drop = useDroppable({ id: date });
  const drag = useDraggable({ id: `day:${date}`, data: source, disabled: !entry });
  const worn = entry?.status === "worn";
  const extras = entry
    ? [entry.outerId, entry.shoesId, entry.bagId].flatMap((id) => (id ? [items[id]] : []))
    : [];
  const summary = entry
    ? `${worn ? "입음" : "계획"}: ${[items[entry.topId], items[entry.bottomId], ...extras].map((i) => i.name).join(", ")}, ${SEASON_LABEL[entry.season]} 리스트${repeated ? ", 다른 날과 겹침" : ""}`
    : "비어 있음";

  return (
    <div className={cn("flex min-w-0 flex-col gap-0.5", outside && "opacity-50")}>
      {/* 칸 사이 틈까지 덮어 한 계절이 이어진 띠로 보이게 한다. */}
      <span aria-hidden className={cn("-mx-0.5 h-1 md:-mx-[3px]", SEASON_COLOR[season])} />
      <button
        ref={(node) => {
          drop.setNodeRef(node);
          drag.setNodeRef(node);
        }}
        type="button"
        {...drag.listeners}
        onClick={onClick}
        aria-label={`${label}, ${SEASON_LABEL[season]}, ${summary}`}
        aria-current={today ? "date" : undefined}
        className={cn(
          "flex min-h-22 w-full min-w-0 flex-1 touch-manipulation flex-col items-center rounded-lg border bg-card p-1 outline-none select-none [-webkit-touch-callout:none] hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50 md:min-h-30 md:p-1.5",
          outside && "bg-transparent",
          entry && !worn && "border-dashed border-primary/60",
          worn && "border-primary/40 bg-accent",
          inviting && "border-primary/60",
          drop.isOver && "border-solid border-primary ring-2 ring-primary",
          drag.isDragging && "opacity-40",
        )}
      >
        <span className="flex h-5 w-full items-center justify-between text-xs tabular-nums">
          <span
            className={cn(
              "flex h-5 min-w-5 items-center justify-center rounded-full px-1",
              today && "bg-primary font-semibold text-primary-foreground",
            )}
          >
            {Number(date.slice(8))}
          </span>
          {worn && <Check className="size-3.5 text-primary" strokeWidth={3} />}
          {repeated && <TriangleAlert className="size-3.5 text-warning" strokeWidth={2.5} />}
        </span>
        {entry && (
          <>
            <PairArt top={items[entry.topId]} bottom={items[entry.bottomId]} className="w-7 md:w-10" />
            {extras.length > 0 && (
              <span className="mt-0.5 flex justify-center">
                {extras.map((item) => (
                  <Garment key={item.id} item={item} className="size-3.5 md:size-5" />
                ))}
              </span>
            )}
          </>
        )}
      </button>
    </div>
  );
}
