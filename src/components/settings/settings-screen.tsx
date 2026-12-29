"use client";

import { format, getDaysInMonth, parseISO } from "date-fns";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { SEASON_COLOR } from "@/components/wardrobe/season-toggle";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { useToday } from "@/hooks/use-today";
import { cn } from "@/lib/utils";
import { seasonSpan } from "@/lib/wardrobe/dates";
import { plannedDates } from "@/lib/wardrobe/operations";
import {
  DEFAULT_SEASON_STARTS,
  SEASONS,
  SEASON_LABEL,
  inSeasonOrder,
  type Season,
} from "@/lib/wardrobe/schema";
import { useWardrobe } from "@/lib/wardrobe/store";

export function SettingsScreen() {
  const { days, settings, updateSettings, setAutoWorn, putDays } = useWardrobe();
  const today = useToday();

  function onAutoWorn(on: boolean) {
    const planned = on ? plannedDates(days, "", today).filter((date) => date !== today) : [];
    setAutoWorn(on, today);
    if (planned.length === 0) return;
    toast(`지나간 ${planned.length}일을 입음으로 기록했어요`, {
      id: "auto-worn",
      action: {
        label: "실행 취소",
        onClick: () => {
          setAutoWorn(false, today);
          putDays(Object.fromEntries(planned.map((date) => [date, days[date]])));
        },
      },
    });
  }

  return (
    <div className="flex max-w-xl flex-col gap-5">
      <PageHeader title="옵션" />

      <section aria-label="착용 기록" className="divide-y rounded-xl border bg-card px-4">
        <Option
          id="no-repeat"
          title="구간 내 중복 선택 불가"
          description="설정을 켜면 모든 조합은 한 계절당 하루만 사용 가능합니다"
          checked={settings.noRepeat}
          onChange={(noRepeat) => updateSettings({ noRepeat })}
        />
        <Option
          id="auto-worn"
          title="지나간 날짜는 자동 입음 기록"
          description="설정을 켜면 과거 날짜에 선택한 조합은 자동으로 입었다고 기록됩니다"
          checked={settings.autoWornThrough !== null}
          onChange={onAutoWorn}
        />
      </section>

      <SeasonPeriods year={parseISO(today).getFullYear()} />
    </div>
  );
}

function Option({
  id,
  title,
  description,
  checked,
  onChange,
}: {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-4 py-4">
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="font-medium">
          {title}
        </label>
        <p id={`${id}-description`} className="mt-1 text-sm text-muted-foreground">
          {description}
        </p>
      </div>
      <Switch
        id={id}
        aria-describedby={`${id}-description`}
        checked={checked}
        onCheckedChange={onChange}
      />
    </div>
  );
}

function SeasonPeriods({ year }: { year: number }) {
  const starts = useWardrobe((s) => s.settings.seasonStarts);
  const updateSettings = useWardrobe((s) => s.updateSettings);
  const isDefault = SEASONS.every((season) => starts[season] === DEFAULT_SEASON_STARTS[season]);

  function change(season: Season, start: string) {
    const next = { ...starts, [season]: start };
    if (inSeasonOrder(next)) {
      updateSettings({ seasonStarts: next });
      return;
    }
    toast.error("계절 순서가 뒤바뀌는 날짜예요", {
      id: "season-order",
      description: "앞뒤 계절의 시작일 사이로 골라 주세요.",
    });
  }

  return (
    <section aria-labelledby="season-periods" className="rounded-xl border bg-card p-4">
      <div className="flex min-h-10 items-center justify-between gap-3">
        <h2 id="season-periods" className="font-medium">
          계절 기간
        </h2>
        {!isDefault && (
          <Button
            variant="ghost"
            onClick={() => updateSettings({ seasonStarts: DEFAULT_SEASON_STARTS })}
          >
            기본값으로
          </Button>
        )}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        달력에 표시할 색과 처음 보여 줄 조합 리스트를 정해요. 환절기에는 기간과 다른 계절의 조합도 고를
        수 있어요.
      </p>
      <ul className="mt-4 flex flex-col gap-3">
        {SEASONS.map((season) => (
          <li key={season} className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="flex w-14 items-center gap-2 font-medium">
              <span aria-hidden className={cn("size-3 rounded-full", SEASON_COLOR[season])} />
              {SEASON_LABEL[season]}
            </span>
            <YearlyDateSelect
              label={`${SEASON_LABEL[season]} 시작`}
              value={starts[season]}
              onChange={(start) => change(season, start)}
            />
            <span className="text-sm text-muted-foreground tabular-nums">
              ~ {format(seasonSpan(season, year, starts).end, "M월 d일")}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const pad = (value: number) => String(value).padStart(2, "0");
/** 해마다 있는 날짜만 고르게 하려고 평년을 쓴다. */
const daysIn = (month: number) => getDaysInMonth(new Date(2025, month - 1));
const upTo = (count: number) => Array.from({ length: count }, (_, i) => i + 1);

function YearlyDateSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [month, day] = value.split("-").map(Number);
  return (
    <span className="flex gap-1.5">
      <NativeSelect
        aria-label={`${label} 월`}
        value={month}
        onChange={(event) => {
          const next = Number(event.target.value);
          onChange(`${pad(next)}-${pad(Math.min(day, daysIn(next)))}`);
        }}
      >
        {upTo(12).map((m) => (
          <NativeSelectOption key={m} value={m}>
            {m}월
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <NativeSelect
        aria-label={`${label} 일`}
        value={day}
        onChange={(event) => onChange(`${pad(month)}-${pad(Number(event.target.value))}`)}
      >
        {upTo(daysIn(month)).map((d) => (
          <NativeSelectOption key={d} value={d}>
            {d}일
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </span>
  );
}
