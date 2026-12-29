"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, HardDriveDownload, Layers2, Settings2, Shirt } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import { useToday } from "@/hooks/use-today";
import { cn } from "@/lib/utils";
import { useWardrobe } from "@/lib/wardrobe/store";

const NAV = [
  { href: "/", label: "캘린더", icon: CalendarDays },
  { href: "/outfits", label: "조합", icon: Layers2 },
  { href: "/closet", label: "옷장", icon: Shirt },
  { href: "/backup", label: "백업", icon: HardDriveDownload },
  { href: "/settings", label: "옵션", icon: Settings2 },
] as const;

const PROBLEM = {
  damaged:
    "저장된 데이터를 읽지 못해 빈 옷장으로 열었어요. 원래 데이터는 백업 화면에서 내려받을 수 있어요.",
  unreadable: "브라우저 저장소를 쓸 수 없어요. 지금 입력한 내용은 창을 닫으면 사라져요.",
  "not-saved":
    "방금 바꾼 내용을 저장하지 못했어요. 창을 닫기 전에 백업 화면에서 파일로 내보내 주세요.",
};

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const problem = useWardrobe((s) => s.problem);
  const connect = useWardrobe((s) => s.connect);
  useEffect(() => connect(), [connect]);

  const today = useToday();
  const ready = useWardrobe((s) => s.ready);
  const autoWornThrough = useWardrobe((s) => s.settings.autoWornThrough);
  const catchUpWorn = useWardrobe((s) => s.catchUpWorn);
  // 앱을 열 때, 자정이 지났을 때, 백업을 불러왔을 때 밀린 날짜를 처리한다.
  useEffect(() => {
    if (ready && today) catchUpWorn(today);
  }, [ready, today, autoWornThrough, catchUpWorn]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-7xl flex-col md:flex-row">
      <nav
        aria-label="주 메뉴"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] md:sticky md:top-0 md:h-dvh md:w-48 md:shrink-0 md:border-t-0 md:bg-transparent md:p-5 md:pt-6"
      >
        <p className="mb-5 hidden px-3 text-lg font-bold tracking-tight md:block">옷장 캘린더</p>
        <ul className="flex md:flex-col md:gap-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-14 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset md:h-11 md:flex-row md:justify-start md:gap-3 md:rounded-lg md:px-3 md:text-sm md:hover:bg-muted",
                    active && "text-primary md:bg-accent md:hover:bg-accent",
                  )}
                >
                  <Icon className="size-5" strokeWidth={active ? 2.25 : 1.75} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <main className="min-w-0 flex-1 px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:px-6 md:py-6">
        {problem && (
          <p role="alert" className="mb-4 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {PROBLEM[problem]}
          </p>
        )}
        {children}
      </main>
      <Toaster
        position="bottom-center"
        visibleToasts={1}
        mobileOffset={{ bottom: "calc(4.25rem + env(safe-area-inset-bottom))" }}
      />
    </div>
  );
}
