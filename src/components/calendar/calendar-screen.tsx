"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useDraggable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core";
import { addMonths, endOfMonth, format, isSameMonth, parseISO, startOfMonth } from "date-fns";
import { ko } from "date-fns/locale";
import { CheckCheck, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { PairArt } from "@/components/wardrobe/garment";
import {
  SEASON_COLOR,
  SeasonToggle,
  matchesSeason,
  type SeasonFilter,
} from "@/components/wardrobe/season-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import { useToday } from "@/hooks/use-today";
import { cn } from "@/lib/utils";
import { monthGrid, nearestSpan, seasonOf, toDateKey } from "@/lib/wardrobe/dates";
import { plannedDates } from "@/lib/wardrobe/operations";
import { buildPairs, chooseFrom, type Pair } from "@/lib/wardrobe/pairs";
import { findRepeat, findRepeatAfterMove } from "@/lib/wardrobe/repeats";
import {
  SEASONS,
  SEASON_LABEL,
  type DayEntry,
  type Item,
  type SeasonStarts,
} from "@/lib/wardrobe/schema";
import { dataOf, useWardrobe } from "@/lib/wardrobe/store";
import { DayCell } from "./day-cell";
import { DayEditor } from "./day-editor";

/** 조합과, 그 조합을 집은 리스트. 집은 뒤에 리스트를 바꿔 봐도 처음 고른 리스트로 남는다. */
type Picked = { pair: Pair; list: SeasonFilter };

export type DragSource = ({ type: "pair" } & Picked) | { type: "day"; date: string };

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

const dayName = (date: string) => format(parseISO(date), "M월 d일 EEEE", { locale: ko });

const announcements: Announcements = {
  onDragStart: () => "조합을 집었어요.",
  onDragOver: ({ over }) => (over ? `${dayName(String(over.id))} 위에 있어요.` : undefined),
  onDragEnd: ({ over }) => (over ? `${dayName(String(over.id))}에 놓았어요.` : "제자리로 돌아갔어요."),
  onDragCancel: () => "옮기기를 취소했어요.",
};

export function CalendarScreen() {
  const { items, verdicts, days, settings, placePair, moveDay, putDays, markWorn } = useWardrobe();
  const { seasonStarts } = settings;
  const today = useToday();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  /** 직접 고르기 전에는 보고 있는 달의 계절을 따라간다. */
  const [pickedSeason, setPickedSeason] = useState<SeasonFilter | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [dragging, setDragging] = useState<DragSource | null>(null);
  const [selected, setSelected] = useState(today);
  const [open, setOpen] = useState(false);

  const monthStart = toDateKey(month);
  const monthEnd = toDateKey(endOfMonth(month));
  const inThisMonth = isSameMonth(month, parseISO(today));
  const season = pickedSeason ?? seasonOf(inThisMonth ? parseISO(today) : month, seasonStarts);
  const staged = useMemo(
    () => buildPairs({ items, verdicts }).filter((pair) => pair.verdict === "staged"),
    [items, verdicts],
  );
  const tray = staged
    .filter((pair) => matchesSeason(pair.seasons, season))
    .map((pair) => ({ pair, usedOn: usedThisMonth(pair) }))
    .sort((a, b) => Number(a.usedOn !== null) - Number(b.usedOn !== null));
  const armed = picked && staged.some((pair) => pair.key === picked.pair.key) ? picked : null;
  const unrecorded = plannedDates(days, monthStart, monthEnd < today ? monthEnd : today);

  /**
   * 이 달 어느 날에 놓아도 겹치면 이미 쓴 날짜를 돌려준다. 여름에 겨울 리스트를 볼 때처럼
   * 달 중간에 가까운 겨울이 바뀌면 표시하지 않고, 놓는 날짜로 다시 판단한다.
   */
  function usedThisMonth(pair: Pair) {
    const [first, last] = [monthStart, monthEnd].map((date) =>
      findRepeat({ days, settings }, date, chooseFrom(season, pair, date, seasonStarts), null),
    );
    return first && last;
  }

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // 길게 눌러야 끌리므로, 평소처럼 넘기는 손짓은 스크롤로 남는다.
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  );

  function goTo(next: Date) {
    setMonth(startOfMonth(next));
    setPickedSeason(null);
  }

  function undoable(message: string, before: Record<string, DayEntry | null>) {
    toast.dismiss("repeat");
    toast(message, {
      id: "day",
      action: { label: "실행 취소", onClick: () => putDays(before) },
    });
  }

  function refuse(usedOn: string) {
    // 같은 id를 쓰면 sonner가 앞 알림의 실행 취소 버튼을 물려받으므로 따로 띄운다.
    toast.dismiss("day");
    toast.error(`${dayName(usedOn)}에 이미 쓴 조합이에요`, {
      id: "repeat",
      description: "한 계절에 하루만 쓸 수 있어요. 옵션에서 바꿀 수 있어요.",
    });
  }

  function place(date: string, { pair, list }: Picked) {
    const choice = chooseFrom(list, pair, date, seasonStarts);
    const usedOn = findRepeat({ days, settings }, date, choice);
    if (usedOn) {
      refuse(usedOn);
      return;
    }
    const before = { [date]: days[date] ?? null };
    placePair(date, choice, today);
    setPicked(null);
    undoable(`${dayName(date)}에 놓았어요`, before);
  }

  function onDayClick(date: string) {
    if (armed) {
      place(date, armed);
      return;
    }
    toast.dismiss();
    setSelected(date);
    setOpen(true);
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    setDragging(null);
    if (!over) return;
    const source = active.data.current as DragSource;
    const date = String(over.id);
    if (source.type === "pair") {
      place(date, source);
    } else if (source.date !== date) {
      const usedOn = findRepeatAfterMove(dataOf(useWardrobe.getState()), source.date, date, today);
      if (usedOn) {
        refuse(usedOn);
        return;
      }
      const before = { [source.date]: days[source.date] ?? null, [date]: days[date] ?? null };
      moveDay(source.date, date, today);
      undoable(days[date] ? "두 날짜의 코디를 바꿨어요" : `${dayName(date)}로 옮겼어요`, before);
    }
  }

  function clear(date: string) {
    const before = { [date]: days[date] ?? null };
    putDays({ [date]: null });
    setOpen(false);
    undoable(`${dayName(date)}을 비웠어요`, before);
  }

  function recordMonth() {
    const before = Object.fromEntries(unrecorded.map((date) => [date, days[date]]));
    markWorn(unrecorded);
    undoable(`${unrecorded.length}일을 입음으로 기록했어요`, before);
  }

  return (
    <DndContext
      id="calendar"
      sensors={sensors}
      collisionDetection={pointerWithin}
      accessibility={{
        announcements,
        screenReaderInstructions: { draggable: "날짜를 눌러 조합을 고를 수 있어요." },
      }}
      onDragStart={({ active }) => {
        setPicked(null);
        setDragging(active.data.current as DragSource);
      }}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragging(null)}
    >
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-6">
        <section aria-label="달력" className="min-w-0">
          <header className="mb-3 flex items-center">
            <h1 className="flex-1 text-2xl font-bold tracking-tight tabular-nums">
              {format(month, "yyyy년 M월")}
            </h1>
            {!inThisMonth && (
              <Button variant="outline" className="mr-1" onClick={() => goTo(parseISO(today))}>
                오늘
              </Button>
            )}
            <Button variant="ghost" size="icon" aria-label="이전 달" onClick={() => goTo(addMonths(month, -1))}>
              <ChevronLeft className="size-5" />
            </Button>
            <Button variant="ghost" size="icon" aria-label="다음 달" onClick={() => goTo(addMonths(month, 1))}>
              <ChevronRight className="size-5" />
            </Button>
          </header>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <SeasonLegend from={monthStart} to={monthEnd} starts={seasonStarts} />
            <Button variant="outline" disabled={unrecorded.length === 0} onClick={recordMonth}>
              <CheckCheck /> 일괄 입음으로 기록
              {unrecorded.length > 0 && <span className="tabular-nums">{unrecorded.length}일</span>}
            </Button>
          </div>
          <div className="-mx-2 grid grid-cols-7 gap-1 md:mx-0 md:gap-1.5">
            {WEEKDAYS.map((name, index) => (
              <div
                key={name}
                className={cn("pb-1 text-center text-xs text-muted-foreground", index === 0 && "text-destructive")}
              >
                {name}
              </div>
            ))}
            {monthGrid(month).map((day) => {
              const date = toDateKey(day);
              const entry = days[date];
              return (
                <DayCell
                  key={date}
                  date={date}
                  label={dayName(date)}
                  entry={entry}
                  items={items}
                  season={seasonOf(day, seasonStarts)}
                  repeated={
                    entry?.status === "planned" && findRepeat({ days, settings }, date, entry) !== null
                  }
                  today={date === today}
                  outside={!isSameMonth(day, month)}
                  inviting={armed !== null}
                  onClick={() => onDayClick(date)}
                />
              );
            })}
          </div>
        </section>

        <aside aria-label="고른 조합" className="min-w-0 lg:sticky lg:top-6">
          <h2 className="font-semibold">고른 조합</h2>
          <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">
            {armed ? (
              <>놓을 날짜를 눌러 주세요.</>
            ) : (
              <>
                <span className="lg:hidden">누른 다음 날짜를 누르거나, 길게 눌러 끌어다 놓으세요.</span>
                <span className="hidden lg:inline">날짜로 끌어다 놓거나, 누른 다음 날짜를 누르세요.</span>
              </>
            )}
          </p>
          <SeasonToggle value={season} onChange={setPickedSeason} />
          {tray.length === 0 ? (
            <div className="mt-3 rounded-xl border border-dashed border-input p-4 text-sm text-muted-foreground">
              <p className="mb-3">
                {Object.keys(items).length === 0
                  ? "옷장에 옷을 넣으면 시작할 수 있어요."
                  : "이 계절에 고른 조합이 없어요."}
              </p>
              <Link
                href={Object.keys(items).length === 0 ? "/closet" : "/outfits"}
                className={buttonVariants({ variant: "outline" })}
              >
                {Object.keys(items).length === 0 ? "옷 추가하러 가기" : "조합 고르러 가기"}
              </Link>
            </div>
          ) : (
            <ul className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:max-h-[calc(100dvh-14rem)] lg:grid-cols-2 lg:overflow-y-auto lg:px-0">
              {tray.map(({ pair, usedOn }) => (
                <li key={pair.key} className="shrink-0">
                  <TrayPair
                    pair={pair}
                    list={season}
                    usedOn={usedOn}
                    armed={pair.key === armed?.pair.key}
                    onClick={() => {
                      if (usedOn) refuse(usedOn);
                      else setPicked(pair.key === armed?.pair.key ? null : { pair, list: season });
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      <DragOverlay dropAnimation={null}>
        {dragging && <DragPreview source={dragging} days={days} items={items} />}
      </DragOverlay>

      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title={selected ? dayName(selected) : ""}
        description={days[selected] ? "입을 옷과 메모를 정리해요." : "이날 입을 조합을 골라요."}
      >
        {selected && (
          <DayEditor
            key={selected}
            date={selected}
            season={seasonOf(parseISO(selected), seasonStarts)}
            today={today}
            staged={staged}
            onClear={() => clear(selected)}
          />
        )}
      </ResponsiveDialog>
    </DndContext>
  );
}

/** 이 달에 걸친 계절과 그 기간. 달력 칸 위의 띠와 같은 색을 쓴다. */
function SeasonLegend({ from, to, starts }: { from: string; to: string; starts: SeasonStarts }) {
  const spans = SEASONS.map((season) => ({ season, ...nearestSpan(from, season, starts) }))
    .filter(({ start, end }) => toDateKey(start) <= to && toDateKey(end) >= from)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  return (
    <ul aria-label="계절 기간" className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
      {spans.map(({ season, start, end }) => (
        <li key={season} className="flex items-center gap-1.5">
          <span aria-hidden className={cn("h-1.5 w-4 rounded-full", SEASON_COLOR[season])} />
          <span className="font-medium text-foreground">{SEASON_LABEL[season]}</span>
          {format(start, "M.d")}~{format(end, "M.d")}
        </li>
      ))}
    </ul>
  );
}

function TrayPair({
  pair,
  list,
  usedOn,
  armed,
  onClick,
}: Picked & { usedOn: string | null; armed: boolean; onClick: () => void }) {
  const source: DragSource = { type: "pair", pair, list };
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: `pair:${pair.key}`,
    data: source,
    disabled: usedOn !== null,
  });
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...listeners}
      aria-pressed={armed}
      aria-disabled={usedOn !== null}
      onClick={onClick}
      className={cn(
        "flex w-24 cursor-grab touch-manipulation flex-col items-center gap-1.5 rounded-xl border bg-card p-2 text-xs leading-tight outline-none select-none [-webkit-touch-callout:none] hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset lg:w-full",
        armed && "border-primary bg-accent",
        isDragging && "opacity-40",
        usedOn && "cursor-not-allowed bg-transparent hover:border-border",
      )}
    >
      <PairArt top={pair.top} bottom={pair.bottom} className={cn("w-12", usedOn && "opacity-40")} />
      <span className="w-full text-center">
        <span className="block truncate font-medium">{pair.top.name}</span>
        <span className="block truncate text-muted-foreground">{pair.bottom.name}</span>
        {usedOn && <span className="mt-1 block font-medium">{format(parseISO(usedOn), "M.d")}에 씀</span>}
      </span>
    </button>
  );
}

function DragPreview({
  source,
  days,
  items,
}: {
  source: DragSource;
  days: Record<string, DayEntry>;
  items: Record<string, Item>;
}) {
  const pair =
    source.type === "pair"
      ? source.pair
      : days[source.date] && {
          top: items[days[source.date].topId],
          bottom: items[days[source.date].bottomId],
        };
  if (!pair) return null;
  return (
    <div className="flex w-fit rotate-3 cursor-grabbing rounded-xl border border-primary bg-card p-2 shadow-lg">
      <PairArt top={pair.top} bottom={pair.bottom} className="w-12" />
    </div>
  );
}
