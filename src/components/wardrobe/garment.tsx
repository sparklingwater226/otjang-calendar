import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Category, Item } from "@/lib/wardrobe/schema";

const SHAPE: Record<Category, { body: string; detail: ReactNode }> = {
  top: {
    body: "M17 7 8 11.5 3.5 21l7.5 4 2.5-4v20h21V21l2.5 4 7.5-4L40 11.5 31 7c-2 4-12 4-14 0Z",
    detail: <path d="M15.500 8c3 6 14 6 17 0" />,
  },
  bottom: {
    body: "M13.500 6h21L39 42H27.500L24 20l-3.500 22H9Z",
    detail: <path d="M13 11h22M24 11v9" />,
  },
  outer: {
    body: "M17 4.500 8.500 9 4 37h7l2-15v22h22V22l2 15h7L39.500 9 31 4.500l-7 5Z",
    detail: <path d="m17 4.500 7 12 7-12M24 16.500V44M16.500 32h4M27.500 32h4" />,
  },
  shoes: {
    body: "M4.500 15c4 3.500 9 2.500 12-1.500L29 24c5 2.500 14.500 2 14.500 9.500V37h-39Z",
    detail: <path d="M4.500 32.500h39M20 21l3-3M24 24.500l3-3" />,
  },
  bag: {
    body: "M8.500 17h31L43 42.500H5Z",
    detail: <path d="M16 22v-6c0-13 16-13 16 0v6" />,
  },
};

function isDark(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 < 110;
}

/** 옷 사진 기능이 생기면 이 컴포넌트가 사진을 대신 보여 주면 된다. */
export function Garment({
  item,
  className,
}: {
  item: Pick<Item, "category" | "color">;
  className?: string;
}) {
  const { body, detail } = SHAPE[item.category];
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cn("size-10 shrink-0", className)}>
      {item.category === "bag" && (
        <path d="M16 18v-2c0-13 16-13 16 0v2" fill="none" stroke="#5b6472" strokeWidth={2} />
      )}
      <path d={body} fill={item.color} stroke="#5b6472" strokeWidth={1.5} strokeLinejoin="round" />
      <g
        fill="none"
        stroke={isDark(item.color) ? "#ffffff80" : "#00000059"}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        clipPath={item.category === "bag" ? "inset(36% 0 0 0)" : undefined}
      >
        {detail}
      </g>
    </svg>
  );
}

export function PairArt({
  top,
  bottom,
  className,
}: {
  top: Item;
  bottom: Item;
  className?: string;
}) {
  return (
    <span className={cn("flex w-14 flex-col items-center", className)}>
      <Garment item={top} className="relative z-10 size-auto w-full" />
      <Garment item={bottom} className="-mt-[24%] size-auto w-full" />
    </span>
  );
}
