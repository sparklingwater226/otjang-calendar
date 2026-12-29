"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { SEASONS, SEASON_LABEL, type Season } from "@/lib/wardrobe/schema";

export const SEASON_COLOR: Record<Season, string> = {
  spring: "bg-season-spring",
  summer: "bg-season-summer",
  autumn: "bg-season-autumn",
  winter: "bg-season-winter",
};

export type SeasonFilter = Season | "all";

export function matchesSeason(seasons: Season[], filter: SeasonFilter) {
  return filter === "all" || seasons.includes(filter);
}

export function SeasonToggle({
  value,
  onChange,
}: {
  value: SeasonFilter;
  onChange: (value: SeasonFilter) => void;
}) {
  return (
    <ToggleGroup
      aria-label="계절"
      variant="outline"
      spacing={1.5}
      value={[value]}
      onValueChange={([next]) => next && onChange(next as SeasonFilter)}
    >
      <ToggleGroupItem value="all" className="bg-card px-3">
        전체
      </ToggleGroupItem>
      {SEASONS.map((season) => (
        <ToggleGroupItem key={season} value={season} className="bg-card px-3">
          {SEASON_LABEL[season]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
