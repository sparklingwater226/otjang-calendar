"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { PairArt } from "@/components/wardrobe/garment";
import { SeasonToggle, matchesSeason, type SeasonFilter } from "@/components/wardrobe/season-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { seasonOf } from "@/lib/wardrobe/dates";
import { buildPairs, type Pair } from "@/lib/wardrobe/pairs";
import type { Verdict } from "@/lib/wardrobe/schema";
import { useWardrobe } from "@/lib/wardrobe/store";

const TABS = [
  {
    value: "undecided",
    label: "미정",
    verdict: null,
    empty: "정할 조합이 없어요",
    hint: "이 계절의 조합을 모두 정했어요. 옷을 추가하면 새 조합이 여기에 나와요.",
  },
  {
    value: "staged",
    label: "고른 조합",
    verdict: "staged",
    empty: "아직 고른 조합이 없어요",
    hint: "미정에서 어울리는 조합을 고르면 캘린더에 놓을 수 있어요.",
  },
  {
    value: "culled",
    label: "뺀 조합",
    verdict: "culled",
    empty: "뺀 조합이 없어요",
    hint: "어울리지 않는 조합을 빼면 여기에 모여요. 언제든 되돌릴 수 있어요.",
  },
] as const;

export function OutfitsScreen() {
  const items = useWardrobe((s) => s.items);
  const verdicts = useWardrobe((s) => s.verdicts);
  const setVerdict = useWardrobe((s) => s.setVerdict);
  const seasonStarts = useWardrobe((s) => s.settings.seasonStarts);
  const [season, setSeason] = useState<SeasonFilter>(() => seasonOf(new Date(), seasonStarts));

  const all = useMemo(() => buildPairs({ items, verdicts }), [items, verdicts]);
  const pairs = all.filter((pair) => matchesSeason(pair.seasons, season));

  function judge(pair: Pair, verdict: Verdict) {
    const next = pair.verdict === verdict ? null : verdict;
    setVerdict(pair.key, next);
    const message = next === "staged" ? "골랐어요" : next === "culled" ? "뺐어요" : "미정으로 돌렸어요";
    toast(message, {
      id: "verdict",
      description: `${pair.top.name} + ${pair.bottom.name}`,
      action: { label: "실행 취소", onClick: () => setVerdict(pair.key, pair.verdict) },
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="조합" />
      <SeasonToggle value={season} onChange={setSeason} />
      {pairs.length === 0 ? (
        <EmptyState
          title={all.length === 0 ? "아직 만들 조합이 없어요" : "이 계절에는 조합이 없어요"}
          body="같은 계절에 입는 상의와 하의가 하나씩 있으면 조합이 자동으로 만들어져요."
        >
          <Link href="/closet" className={buttonVariants({ size: "lg" })}>
            옷장으로 가기
          </Link>
        </EmptyState>
      ) : (
        <Tabs defaultValue="undecided" className="gap-4">
          <TabsList className="w-full md:w-96">
            {TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
                <span className="font-normal tabular-nums opacity-70">
                  {pairs.filter((pair) => pair.verdict === tab.verdict).length}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
          {TABS.map((tab) => {
            const list = pairs.filter((pair) => pair.verdict === tab.verdict);
            return (
              <TabsContent key={tab.value} value={tab.value}>
                {list.length === 0 ? (
                  <EmptyState title={tab.empty} body={tab.hint} />
                ) : (
                  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {list.map((pair) => (
                      <PairCard key={pair.key} pair={pair} onJudge={(verdict) => judge(pair, verdict)} />
                    ))}
                  </ul>
                )}
              </TabsContent>
            );
          })}
        </Tabs>
      )}
    </div>
  );
}

function PairCard({ pair, onJudge }: { pair: Pair; onJudge: (verdict: Verdict) => void }) {
  const name = `${pair.top.name} + ${pair.bottom.name}`;
  const staged = pair.verdict === "staged";
  const culled = pair.verdict === "culled";
  return (
    <li className="flex flex-col items-center rounded-xl border bg-card p-3">
      <PairArt top={pair.top} bottom={pair.bottom} className="w-20" />
      <p className="mt-2 mb-3 w-full text-center text-sm leading-snug">
        <span className="block truncate font-medium">{pair.top.name}</span>
        <span className="block truncate text-muted-foreground">{pair.bottom.name}</span>
      </p>
      <div className="mt-auto grid w-full grid-cols-2 gap-2">
        <Button
          variant={culled ? "destructive" : "outline"}
          size="lg"
          aria-pressed={culled}
          aria-label={`${name} 빼기`}
          onClick={() => onJudge("culled")}
        >
          <X />
        </Button>
        <Button
          variant={staged ? "default" : "outline"}
          size="lg"
          aria-pressed={staged}
          aria-label={`${name} 고르기`}
          onClick={() => onJudge("staged")}
        >
          <Check />
        </Button>
      </div>
    </li>
  );
}
