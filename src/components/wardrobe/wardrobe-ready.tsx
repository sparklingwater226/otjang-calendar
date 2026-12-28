"use client";

import type { ReactNode } from "react";
import { useWardrobe } from "@/lib/wardrobe/store";

/**
 * 화면은 로컬 스토리지와 오늘 날짜에 기대므로 저장된 옷장을 읽은 뒤에 그린다.
 * 레이아웃이 아니라 페이지 안에서 기다려야 Next.js가 페이지를 그려진 것으로 본다.
 */
export function WardrobeReady({ children }: { children: ReactNode }) {
  const ready = useWardrobe((s) => s.ready);
  if (ready) return children;
  return (
    <p className="py-20 text-center text-sm text-muted-foreground">옷장을 여는 중이에요.</p>
  );
}
