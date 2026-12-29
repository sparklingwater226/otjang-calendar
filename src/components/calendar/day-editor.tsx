"use client";

import { useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { Ban, Check, Trash2, TriangleAlert } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Garment, PairArt } from "@/components/wardrobe/garment";
import { SeasonToggle, matchesSeason, type SeasonFilter } from "@/components/wardrobe/season-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { chooseFrom, type Pair } from "@/lib/wardrobe/pairs";
import { findRepeat } from "@/lib/wardrobe/repeats";
import { CATEGORY_LABEL, SEASON_LABEL, type DayEntry, type Item, type Season } from "@/lib/wardrobe/schema";
import { useWardrobe } from "@/lib/wardrobe/store";

const EXTRAS = ["outer", "shoes", "bag"] as const;

type Props = {
  date: string;
  /** 달력 날짜로 본 계절. 처음 보여 줄 리스트를 정한다. */
  season: Season;
  today: string;
  staged: Pair[];
  onClear: () => void;
};

export function DayEditor({ date, season, today, staged, onClear }: Props) {
  const entry = useWardrobe((s) => s.days[date]);
  const placePair = useWardrobe((s) => s.placePair);
  const [choosing, setChoosing] = useState(false);

  if (!entry || choosing) {
    return (
      <PairPicker
        date={date}
        season={entry?.season ?? season}
        staged={staged}
        onPick={(choice) => {
          placePair(date, choice, today);
          setChoosing(false);
        }}
        onCancel={entry ? () => setChoosing(false) : undefined}
      />
    );
  }
  return (
    <EntryForm
      date={date}
      entry={entry}
      future={date > today}
      onChangePair={() => setChoosing(true)}
      onClear={onClear}
    />
  );
}

function PairPicker({
  date,
  season,
  staged,
  onPick,
  onCancel,
}: {
  date: string;
  season: Season;
  staged: Pair[];
  onPick: (choice: ReturnType<typeof chooseFrom>) => void;
  onCancel?: () => void;
}) {
  const [filter, setFilter] = useState<SeasonFilter>(season);
  const days = useWardrobe((s) => s.days);
  const settings = useWardrobe((s) => s.settings);
  const list = staged
    .filter((pair) => matchesSeason(pair.seasons, filter))
    .map((pair) => {
      const choice = chooseFrom(filter, pair, date, settings.seasonStarts);
      return { pair, choice, usedOn: findRepeat({ days, settings }, date, choice) };
    })
    .sort((a, b) => Number(a.usedOn !== null) - Number(b.usedOn !== null));

  return (
    <div className="flex flex-col gap-4">
      <SeasonToggle value={filter} onChange={setFilter} />
      {list.length === 0 ? (
        <EmptyState
          title="고른 조합이 없어요"
          body="조합 화면에서 어울리는 조합을 먼저 골라 주세요."
        >
          <Link href="/outfits" className={buttonVariants({ size: "lg" })}>
            조합 고르러 가기
          </Link>
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {list.map(({ pair, choice, usedOn }) => (
            <li key={pair.key}>
              <button
                type="button"
                disabled={usedOn !== null}
                onClick={() => onPick(choice)}
                className="flex size-full flex-col items-center gap-1.5 rounded-xl border bg-card p-2 text-center text-xs leading-tight outline-none hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:bg-transparent disabled:hover:border-border"
              >
                <PairArt top={pair.top} bottom={pair.bottom} className={cn(usedOn && "opacity-40")} />
                <span className="w-full">
                  <span className="block truncate font-medium">{pair.top.name}</span>
                  <span className="block truncate text-muted-foreground">{pair.bottom.name}</span>
                  {usedOn && (
                    <span className="mt-1 block font-medium">{format(parseISO(usedOn), "M.d")}에 씀</span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {onCancel && (
        <Button variant="ghost" onClick={onCancel}>
          바꾸지 않기
        </Button>
      )}
    </div>
  );
}

function EntryForm({
  date,
  entry,
  future,
  onChangePair,
  onClear,
}: {
  date: string;
  entry: DayEntry;
  future: boolean;
  onChangePair: () => void;
  onClear: () => void;
}) {
  const items = useWardrobe((s) => s.items);
  const updateDay = useWardrobe((s) => s.updateDay);
  const setExtra = useWardrobe((s) => s.setExtra);
  const top = items[entry.topId];
  const bottom = items[entry.bottomId];
  const worn = entry.status === "worn";
  const days = useWardrobe((s) => s.days);
  const settings = useWardrobe((s) => s.settings);
  const repeated = worn ? null : findRepeat({ days, settings }, date, entry);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <PairArt top={top} bottom={bottom} className="w-20" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{top.name}</p>
          <p className="truncate text-muted-foreground">{bottom.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">{SEASON_LABEL[entry.season]} 리스트에서 골랐어요</p>
          <Button variant="outline" className="mt-3" onClick={onChangePair}>
            조합 바꾸기
          </Button>
        </div>
      </div>

      {repeated && (
        <p className="flex items-center gap-2 rounded-lg bg-warning/10 px-3 py-2.5 text-sm text-warning">
          <TriangleAlert className="size-4 shrink-0" />
          {format(parseISO(repeated), "M월 d일")}에도 쓰는 조합이에요.
        </p>
      )}

      {!future && (
        <Button
          size="lg"
          variant={worn ? "default" : "outline"}
          aria-pressed={worn}
          onClick={() => updateDay(date, { status: worn ? "planned" : "worn" })}
        >
          <Check /> {worn ? "이대로 입었어요" : "입었다고 기록하기"}
        </Button>
      )}

      {EXTRAS.map((category) => (
        <ExtraPicker
          key={category}
          label={CATEGORY_LABEL[category]}
          options={Object.values(items)
            .filter(
              (item) =>
                item.category === category &&
                (item.id === entry[`${category}Id`] ||
                  (!item.archived && item.seasons.includes(entry.season))),
            )
            .sort((a, b) => a.createdAt.localeCompare(b.createdAt))}
          value={entry[`${category}Id`]}
          onChange={(id) => setExtra(date, category, id)}
        />
      ))}

      <div className="flex flex-col gap-2">
        <Label htmlFor="day-memo">메모</Label>
        <Textarea
          id="day-memo"
          value={entry.memo}
          maxLength={500}
          placeholder="예: 저녁에 쌀쌀했음"
          onChange={(event) => updateDay(date, { memo: event.target.value })}
        />
      </div>

      <Button variant="destructive" size="lg" onClick={onClear}>
        <Trash2 /> 이날 비우기
      </Button>
    </div>
  );
}

function ExtraPicker({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Item[];
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const optionClass =
    "flex h-22 w-20 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border bg-card px-1.5 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:font-medium";
  return (
    <div>
      <p className="mb-2 text-sm font-medium">{label}</p>
      {options.length === 0 ? (
        <p className="text-sm text-muted-foreground">이 계절에 입는 {label} 항목이 옷장에 없어요.</p>
      ) : (
        <div role="group" aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:-mx-5 md:px-5">
          <button type="button" aria-pressed={value === null} onClick={() => onChange(null)} className={optionClass}>
            <Ban className="size-6 text-muted-foreground" strokeWidth={1.5} />
            없음
          </button>
          {options.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={value === item.id}
              onClick={() => onChange(item.id)}
              className={optionClass}
            >
              <Garment item={item} className="size-10" />
              <span className="w-full truncate text-center">{item.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
