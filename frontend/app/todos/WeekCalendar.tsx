"use client";

// architecture.md §4: Client Component — 날짜 셀 클릭 인터랙션 필요 (위험 1곳).
// 주간뷰 카운트는 getWeekSummary(서버 GROUP BY 집계)에서 받아 props로 수신.
// 날짜 이동: <Link>로 URL searchParams 변경 — router.push 아님 (architecture.md §4).

import Link from "next/link";
import { TodoDateCount } from "../lib/types";

const DAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];

interface WeekCalendarProps {
  dates: string[]; // 일요일부터 토요일까지 7개 YYYY-MM-DD
  summary: TodoDateCount[];
  selectedDate: string;
  currentFilter?: string; // 날짜 이동 시 현재 필터 유지 (OP-003)
  currentSearch?: string; // 날짜 이동 시 현재 검색어 유지
}

export default function WeekCalendar({ dates, summary, selectedDate, currentFilter, currentSearch }: WeekCalendarProps) {
  const countMap = new Map(summary.map((s) => [s.date, s.count]));

  return (
    <div className="grid grid-cols-7 gap-1 bg-white border rounded-xl p-2 shadow-sm">
      {dates.map((date, i) => {
        const count = countMap.get(date) ?? 0;
        const isSelected = date === selectedDate;
        const day = date.slice(8); // DD
        // 날짜 클릭 시 filter·search를 유지해 기존 상태 보존
        const p = new URLSearchParams({ date });
        if (currentFilter && currentFilter !== "all") p.set("filter", currentFilter);
        if (currentSearch) p.set("search", currentSearch);
        const href = `/todos?${p.toString()}`;

        return (
          <Link
            key={date}
            href={href}
            className={`flex flex-col items-center py-2 rounded-lg text-sm transition-colors ${
              isSelected
                ? "bg-blue-500 text-white"
                : "text-gray-700 hover:bg-gray-100"
            }`}
          >
            <span className="text-xs opacity-70">{DAY_LABELS[i]}</span>
            <span className="font-medium mt-0.5">{day}</span>
            {count > 0 && (
              <span
                className={`text-xs mt-1 w-5 h-5 flex items-center justify-center rounded-full ${
                  isSelected
                    ? "bg-white text-blue-500"
                    : "bg-blue-100 text-blue-600"
                }`}
              >
                {count}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}
