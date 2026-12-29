"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { Garment } from "@/components/wardrobe/garment";
import { SeasonToggle, matchesSeason, type SeasonFilter } from "@/components/wardrobe/season-toggle";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { isItemUsed, type ItemDraft } from "@/lib/wardrobe/operations";
import {
  CATEGORIES,
  CATEGORY_LABEL,
  SEASONS,
  SEASON_LABEL,
  type Category,
  type Item,
} from "@/lib/wardrobe/schema";
import { useWardrobe } from "@/lib/wardrobe/store";
import { ItemForm } from "./item-form";

type Editor = { mode: "add"; category: Category } | { mode: "edit"; item: Item };

export function ClosetScreen() {
  const store = useWardrobe();
  const [season, setSeason] = useState<SeasonFilter>("all");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<Item | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const all = Object.values(store.items).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const items = all.filter((item) => !item.archived && matchesSeason(item.seasons, season));
  const archived = all.filter((item) => item.archived);

  function openEditor(next: Editor) {
    setEditor(next);
    setOpen(true);
  }

  function add(draft: ItemDraft) {
    store.addItem(draft);
    // 이어서 추가할 때 아래쪽 저장 버튼을 가리지 않도록 위에 띄운다.
    toast.success(`${draft.name} 추가했어요`, { position: "top-center", duration: 2000 });
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="옷장">
        <Button size="lg" onClick={() => openEditor({ mode: "add", category: "top" })}>
          <Plus /> 옷 추가
        </Button>
      </PageHeader>

      {all.length === 0 ? (
        <EmptyState
          title="가진 옷부터 넣어 볼까요?"
          body="상의와 하의를 넣으면 계절이 맞는 조합이 자동으로 만들어져요."
        />
      ) : (
        <>
          <SeasonToggle value={season} onChange={setSeason} />
          {CATEGORIES.map((category) => {
            const list = items.filter((item) => item.category === category);
            return (
              <section key={category} aria-labelledby={`closet-${category}`}>
                <div className="mb-2 flex items-center justify-between">
                  <h2 id={`closet-${category}`} className="font-semibold">
                    {CATEGORY_LABEL[category]}{" "}
                    <span className="font-normal text-muted-foreground tabular-nums">{list.length}</span>
                  </h2>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`${CATEGORY_LABEL[category]} 추가`}
                    onClick={() => openEditor({ mode: "add", category })}
                  >
                    <Plus />
                  </Button>
                </div>
                {list.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {season === "all" ? "아직 없어요." : `${SEASON_LABEL[season]}에 입는 옷이 없어요.`}
                  </p>
                ) : (
                  <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                    {list.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => openEditor({ mode: "edit", item })}
                          className="flex size-full flex-col items-center gap-2 rounded-xl border bg-card px-2 py-3 text-center outline-none hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                          <Garment item={item} className="size-14" />
                          <span className="line-clamp-2 text-sm leading-tight font-medium break-keep">
                            {item.name}
                          </span>
                          <span className="mt-auto text-xs text-muted-foreground">
                            {item.seasons.length === SEASONS.length
                              ? "사계절"
                              : item.seasons.map((s) => SEASON_LABEL[s]).join(" ")}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
          {archived.length > 0 && (
            <section>
              <h2 className="font-semibold">보관한 옷</h2>
              <p className="mb-2 text-sm text-muted-foreground">
                지난 기록에는 남아 있고, 새 조합에는 나오지 않아요.
              </p>
              <ul className="divide-y rounded-xl border bg-card">
                {archived.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 px-3 py-2">
                    <Garment item={item} className="size-9" />
                    <span className="min-w-0 flex-1 truncate text-sm">{item.name}</span>
                    <Button variant="ghost" onClick={() => store.restoreItem(item.id)}>
                      다시 꺼내기
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title={editor?.mode === "edit" ? "옷 고치기" : "옷 추가"}
        description={
          editor?.mode === "edit"
            ? `${CATEGORY_LABEL[editor.item.category]} 정보를 바꿔요.`
            : "이름, 색, 입는 계절을 정해요."
        }
      >
        {editor?.mode === "edit" && (
          <ItemForm
            key={editor.item.id}
            editing
            initial={editor.item}
            onSave={({ category, name, color, seasons }) => {
              store.updateItem(editor.item.id, { category, name, color, seasons });
              setOpen(false);
            }}
            onDelete={() => {
              setDeleting(editor.item);
              setConfirmOpen(true);
            }}
          />
        )}
        {editor?.mode === "add" && (
          <ItemForm
            key={editor.category}
            editing={false}
            initial={{
              category: editor.category,
              name: "",
              color: "#22242a",
              seasons: season === "all" ? [...SEASONS] : [season],
            }}
            onSave={(draft) => {
              add(draft);
              setOpen(false);
            }}
            onSaveAndContinue={add}
          />
        )}
      </ResponsiveDialog>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{deleting?.name}, 옷장에서 뺄까요?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting && isItemUsed(store, deleting.id)
                ? "달력에 이 옷이 있어서 지우지 않고 보관해요. 나중에 다시 꺼낼 수 있어요."
                : "이 옷과 이 옷으로 고른 조합이 지워져요. 되돌릴 수 없어요."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (!deleting) return;
                // 떠 있는 실행 취소가 지운 옷을 되살려 참조하지 않게 한다.
                toast.dismiss();
                store.removeItem(deleting.id);
                setConfirmOpen(false);
                setOpen(false);
              }}
            >
              {deleting && isItemUsed(store, deleting.id) ? "보관" : "삭제"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
