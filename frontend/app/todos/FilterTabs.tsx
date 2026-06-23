"use client";

// architecture.md §4: Client Component — 탭 클릭 인터랙션 필요 (위험 1곳).
// 필터 이동은 <Link>로 URL searchParams 변경 — router.push 아님.
// 필터링은 서버 DB 쿼리 (actions.ts → backend), 클라이언트 배열 필터 금지.

import Link from "next/link";

const TABS = [
  { label: "전체", value: "all" },
  { label: "진행 중", value: "active" },
  { label: "완료", value: "completed" },
] as const;

type FilterValue = (typeof TABS)[number]["value"];

interface FilterTabsProps {
  selectedDate: string;
  currentFilter?: string;
  currentSearch?: string; // 필터 변경 시 검색어 유지
}

export default function FilterTabs({ selectedDate, currentFilter, currentSearch }: FilterTabsProps) {
  const active: FilterValue = (currentFilter as FilterValue) ?? "all";

  return (
    <div className="flex gap-1 bg-gray-100 rounded-lg p-1 mb-3">
      {TABS.map(({ label, value }) => {
        const p = new URLSearchParams({ date: selectedDate });
        if (value !== "all") p.set("filter", value);
        if (currentSearch) p.set("search", currentSearch);
        const href = `/todos?${p.toString()}`;

        return (
          <Link
            key={value}
            href={href}
            className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors text-center ${
              active === value
                ? "bg-white text-blue-600 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </div>
  );
}
