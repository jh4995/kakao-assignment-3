"use client";

// architecture.md §4: Client Component — 날짜 셀 클릭 인터랙션 필요 (위험 1곳).
// 주간뷰 카운트는 getWeekSummary(서버 GROUP BY 집계)에서 받아 props로 수신.
// 날짜 이동: <Link>로 URL searchParams 변경 — router.push 아님 (architecture.md §4).

import Link from "next/link";
import { TodoDateCount } from "../lib/types";

const DAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];
const DAY_COLORS = [
  "text-red-500",   // 일
  "text-gray-600",  // 월
  "text-gray-600",  // 화
  "text-gray-600",  // 수
  "text-gray-600",  // 목
  "text-gray-600",  // 금
  "text-blue-500",  // 토
];

function getWeekLabel(dates: string[]): string {
  const [y, m, d] = dates[3].split("-").map(Number); // 수요일 기준
  const weekOfMonth = Math.ceil(d / 7);
  return `${y}년 ${m}월 ${weekOfMonth}주차`;
}

interface WeekCalendarProps {
  dates: string[]; // 일요일부터 토요일까지 7개 YYYY-MM-DD
  summary: TodoDateCount[];
  selectedDate: string;
  currentFilter?: string; // 날짜 이동 시 현재 필터 유지 (OP-003)
  currentSearch?: string; // 날짜 이동 시 현재 검색어 유지
}

// toISOString()은 UTC 변환으로 UTC+ 타임존에서 날짜가 하루 밀림 → 로컬 날짜로 직접 포맷
function toLocalDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function WeekCalendar({ dates, summary, selectedDate, currentFilter, currentSearch }: WeekCalendarProps) {
  const countMap = new Map(summary.map((s) => [s.date, s.count]));
  const today = toLocalDateStr(new Date());

  function buildHref(date: string): string {
    const p = new URLSearchParams({ date });
    if (currentFilter && currentFilter !== "all") p.set("filter", currentFilter);
    if (currentSearch) p.set("search", currentSearch);
    return `/todos?${p.toString()}`;
  }

  // 이전/다음 주 첫날 계산 (toLocalDateStr로 UTC 밀림 방지)
  const prevWeek = new Date(`${dates[0]}T00:00:00`);
  prevWeek.setDate(prevWeek.getDate() - 7);
  const nextWeek = new Date(`${dates[6]}T00:00:00`);
  nextWeek.setDate(nextWeek.getDate() + 1);
  const prevWeekHref = buildHref(toLocalDateStr(prevWeek));
  const nextWeekHref = buildHref(toLocalDateStr(nextWeek));

  return (
    <div className="mb-4 bg-white border border-gray-200 rounded-xl p-3 shadow-sm">
      {/* 주차 헤더 */}
      <div className="flex items-center justify-between mb-2">
        <Link
          href={prevWeekHref}
          className="w-7 h-7 flex items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 transition-colors"
          aria-label="이전 주"
        >
          ‹
        </Link>
        <span className="text-sm font-semibold text-gray-700">{getWeekLabel(dates)}</span>
        <Link
          href={nextWeekHref}
          className="w-7 h-7 flex items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 transition-colors"
          aria-label="다음 주"
        >
          ›
        </Link>
      </div>

      {/* 날짜 셀 */}
      <div className="grid grid-cols-7 gap-1">
        {dates.map((date, i) => {
          const count = countMap.get(date) ?? 0;
          const isSelected = date === selectedDate;
          const isToday = date === today;
          const day = date.slice(8); // DD

          let cellClass = "flex flex-col items-center py-2 rounded-lg text-sm transition-colors hover:bg-gray-50 ";
          if (isSelected) {
            cellClass += "ring-2 ring-blue-400 bg-blue-50 ";
          } else if (isToday) {
            cellClass += "bg-yellow-50 ";
          }

          const dayLabelClass = `text-[10px] font-medium ${DAY_COLORS[i]}`;

          let dateBadgeClass = "w-6 h-6 flex items-center justify-center rounded-full font-medium mt-0.5 text-sm ";
          if (isToday && !isSelected) {
            dateBadgeClass += "bg-yellow-300 text-yellow-900";
          } else if (isSelected) {
            dateBadgeClass += "text-blue-600 font-semibold";
          } else {
            dateBadgeClass += DAY_COLORS[i];
          }

          return (
            <Link key={date} href={buildHref(date)} className={cellClass}>
              <span className={dayLabelClass}>{DAY_LABELS[i]}</span>
              <span className={dateBadgeClass}>{day}</span>
              {count > 0 && (
                <span className="bg-blue-100 text-blue-600 rounded-full px-1.5 py-0.5 text-[9px] font-semibold mt-1">
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
