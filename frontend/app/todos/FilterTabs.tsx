"use client";

// architecture.md §4: Client Component — 탭 클릭 인터랙션 필요 (위험 1곳).
// 필터 이동은 <Link>로 URL searchParams 변경 — router.push 아님.
// 필터링은 서버 DB 쿼리 (actions.ts → backend), 클라이언트 배열 필터 금지.

import Link from "next/link";

const TABS = [
  { label: "전체", value: "all" },
  { label: "미완료", value: "active" },
  { label: "완료", value: "completed" },
] as const;

type FilterValue = (typeof TABS)[number]["value"];

interface FilterTabsProps {
  selectedDate: string;
  currentFilter?: string;
}

export default function FilterTabs({ selectedDate, currentFilter }: FilterTabsProps) {
  const active: FilterValue = (currentFilter as FilterValue) ?? "all";

  return (
    <div className="flex gap-1">
      {TABS.map(({ label, value }) => {
        const href =
          value === "all"
            ? `/todos?date=${selectedDate}`
            : `/todos?date=${selectedDate}&filter=${value}`;

        return (
          <Link
            key={value}
            href={href}
            className={`px-3 py-1 text-xs rounded-full transition-colors ${
              active === value
                ? "bg-blue-500 text-white"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </div>
  );
}
