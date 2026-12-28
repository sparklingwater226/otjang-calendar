"use client";

import { useRef, useState, type FormEvent } from "react";
import { Check, Pipette } from "lucide-react";
import { Garment } from "@/components/wardrobe/garment";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import type { ItemDraft } from "@/lib/wardrobe/operations";
import {
  CATEGORIES,
  CATEGORY_LABEL,
  SEASONS,
  SEASON_LABEL,
  type Category,
  type Season,
} from "@/lib/wardrobe/schema";

const COLORS = [
  ["검정", "#22242a"],
  ["회색", "#9aa0a8"],
  ["흰색", "#f8f8f6"],
  ["베이지", "#d9c7a8"],
  ["갈색", "#7a5238"],
  ["네이비", "#27365a"],
  ["데님", "#5f82ac"],
  ["하늘색", "#a9cbe6"],
  ["초록", "#3f6b52"],
  ["카키", "#77754f"],
  ["노랑", "#ebc453"],
  ["주황", "#d97a3f"],
  ["빨강", "#b8383d"],
  ["분홍", "#e6a9b5"],
  ["보라", "#85719f"],
] as const;

type Props = {
  initial: ItemDraft;
  /** 이미 있는 옷은 종류를 바꿀 수 없다. 조합과 달력 기록이 종류에 묶여 있다. */
  editing: boolean;
  onSave: (draft: ItemDraft) => void;
  onSaveAndContinue?: (draft: ItemDraft) => void;
  onDelete?: () => void;
};

export function ItemForm({ initial, editing, onSave, onSaveAndContinue, onDelete }: Props) {
  const [draft, setDraft] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const patch = (next: Partial<ItemDraft>) => setDraft((d) => ({ ...d, ...next }));

  const name = draft.name.trim();
  const customColor = !COLORS.some(([, hex]) => hex === draft.color);

  function submit(save: (draft: ItemDraft) => void) {
    setSubmitted(true);
    if (!name) nameRef.current?.focus();
    if (!name || draft.seasons.length === 0) return false;
    save({ ...draft, name });
    return true;
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    submit(onSave);
  }

  function saveAndContinue() {
    if (onSaveAndContinue && submit(onSaveAndContinue)) {
      patch({ name: "" });
      setSubmitted(false);
      nameRef.current?.focus();
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {!editing && (
        <ToggleGroup
          aria-label="종류"
          variant="outline"
          spacing={1.5}
          className="w-full"
          value={[draft.category]}
          onValueChange={([next]) => next && patch({ category: next as Category })}
        >
          {CATEGORIES.map((category) => (
            <ToggleGroupItem key={category} value={category} className="flex-1 px-1">
              {CATEGORY_LABEL[category]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}

      <div className="flex items-end gap-3">
        <Garment item={draft} className="size-16" />
        <div className="flex flex-1 flex-col gap-2">
          <Label htmlFor="item-name">이름</Label>
          <Input
            id="item-name"
            ref={nameRef}
            value={draft.name}
            maxLength={40}
            autoComplete="off"
            placeholder="예: 네이비 케이블 니트"
            aria-invalid={submitted && !name}
            aria-describedby={submitted && !name ? "item-name-error" : undefined}
            onChange={(event) => patch({ name: event.target.value })}
          />
        </div>
      </div>
      {submitted && !name && (
        <p id="item-name-error" className="-mt-3 text-sm text-destructive">
          이름을 적어 주세요.
        </p>
      )}

      <fieldset>
        <legend className="mb-2 text-sm font-medium">색</legend>
        <div className="grid grid-cols-8 gap-2">
          {COLORS.map(([label, hex]) => (
            <button
              key={hex}
              type="button"
              aria-label={label}
              title={label}
              aria-pressed={draft.color === hex}
              onClick={() => patch({ color: hex })}
              style={{ backgroundColor: hex }}
              className="flex aspect-square max-h-11 items-center justify-center rounded-lg border border-foreground/20 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:ring-2 aria-pressed:ring-primary aria-pressed:ring-offset-2"
            >
              {draft.color === hex && (
                <Check className="size-4 text-white mix-blend-difference" strokeWidth={3} />
              )}
            </button>
          ))}
          <label
            title="직접 고르기"
            style={customColor ? { backgroundColor: draft.color } : undefined}
            className={cn(
              "relative flex aspect-square max-h-11 items-center justify-center rounded-lg border border-dashed border-foreground/40 focus-within:ring-3 focus-within:ring-ring/50",
              customColor && "border-solid ring-2 ring-primary ring-offset-2",
            )}
          >
            <Pipette className={cn("size-4", customColor && "text-white mix-blend-difference")} />
            <input
              type="color"
              aria-label="색 직접 고르기"
              value={draft.color}
              onChange={(event) => patch({ color: event.target.value })}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
          </label>
        </div>
      </fieldset>

      <div>
        <p className="mb-2 text-sm font-medium">입는 계절</p>
        <ToggleGroup
          aria-label="입는 계절"
          multiple
          variant="outline"
          spacing={1.5}
          className="w-full"
          value={draft.seasons}
          onValueChange={(next) => patch({ seasons: SEASONS.filter((s) => (next as Season[]).includes(s)) })}
        >
          {SEASONS.map((season) => (
            <ToggleGroupItem key={season} value={season} className="flex-1">
              {SEASON_LABEL[season]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {submitted && draft.seasons.length === 0 && (
          <p className="mt-2 text-sm text-destructive">계절을 하나 이상 골라 주세요.</p>
        )}
      </div>

      <div className="flex gap-2">
        {onDelete && (
          <Button type="button" variant="destructive" size="lg" onClick={onDelete}>
            삭제
          </Button>
        )}
        {onSaveAndContinue && (
          <Button type="button" variant="outline" size="lg" className="flex-1" onClick={saveAndContinue}>
            저장하고 하나 더
          </Button>
        )}
        <Button type="submit" size="lg" className="flex-1">
          저장
        </Button>
      </div>
    </form>
  );
}
