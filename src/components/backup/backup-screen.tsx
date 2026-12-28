"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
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
import { toDateKey } from "@/lib/wardrobe/dates";
import type { WardrobeData } from "@/lib/wardrobe/schema";
import { DAMAGED_KEY, deserialize, serialize } from "@/lib/wardrobe/storage";
import { dataOf, useWardrobe } from "@/lib/wardrobe/store";

function download(contents: string, name: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Safari는 저장을 시작하기 전에 주소가 사라지면 빈 파일을 만든다.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function readDamaged() {
  try {
    return window.localStorage.getItem(DAMAGED_KEY);
  } catch {
    return null;
  }
}

function count(data: WardrobeData) {
  return `옷 ${Object.keys(data.items).length}벌, 달력 ${Object.keys(data.days).length}일`;
}

export function BackupScreen() {
  const store = useWardrobe();
  const [incoming, setIncoming] = useState<WardrobeData | null>(null);
  const [open, setOpen] = useState(false);
  const [damaged] = useState(readDamaged);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      setIncoming(deserialize(await file.text()));
      setOpen(true);
    } catch {
      toast.error("이 파일은 불러올 수 없어요", {
        description: "옷장 캘린더에서 내보낸 JSON 파일인지 확인해 주세요. 지금 데이터는 그대로예요.",
      });
    }
  }

  return (
    <div className="flex max-w-xl flex-col gap-5">
      <PageHeader title="백업" />
      <p className="text-sm leading-relaxed text-muted-foreground">
        옷장과 기록은 이 브라우저에만 저장돼요. 브라우저 데이터를 지우거나 오래 열지 않으면 사라질 수
        있으니 가끔 파일로 내보내 두세요. 다른 기기로 옮길 때도 이 파일을 쓰면 돼요.
      </p>

      <section className="flex flex-col gap-3 rounded-xl border bg-card p-4">
        <p className="text-sm">
          지금 저장된 데이터: <span className="font-semibold">{count(store)}</span>
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button
            size="lg"
            onClick={() =>
              download(serialize(dataOf(store), 2), `otjang-calendar-${toDateKey(new Date())}.json`)
            }
          >
            <Download /> 파일로 내보내기
          </Button>
          <Button size="lg" variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload /> 파일 불러오기
          </Button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          aria-label="백업 파일"
          className="hidden"
          onChange={onFile}
        />
      </section>

      {damaged && (
        <section className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <p className="text-sm">읽지 못한 예전 데이터가 남아 있어요.</p>
          <Button
            size="lg"
            variant="outline"
            onClick={() => download(damaged, "otjang-calendar-damaged.json")}
          >
            <Download /> 원본 내려받기
          </Button>
        </section>
      )}

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>지금 데이터를 파일로 바꿀까요?</AlertDialogTitle>
            <AlertDialogDescription>
              지금 있는 {count(store)}이 지워지고, 파일의 {incoming && count(incoming)}로 바뀌어요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!incoming) return;
                toast.dismiss();
                store.replaceAll(incoming);
                setOpen(false);
              }}
            >
              바꾸기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
