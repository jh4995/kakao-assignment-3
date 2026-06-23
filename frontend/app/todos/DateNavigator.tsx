// Server Component — 인터랙션 없음, <Link>만 사용 (위험 1곳 해당 없음)
// 전날/다음날 이동 시 filter·search 파라미터 유지 (OP-003)

import Link from "next/link";

function formatKorean(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return `${y}년 ${m}월 ${d}일`;
}

function buildHref(date: string, filter?: string, search?: string): string {
  const p = new URLSearchParams({ date });
  if (filter && filter !== "all") p.set("filter", filter);
  if (search) p.set("search", search);
  return `/todos?${p.toString()}`;
}

interface DateNavigatorProps {
  date: string;      // YYYY-MM-DD (선택된 날)
  prevDate: string;  // 전날
  nextDate: string;  // 다음날
  currentFilter?: string;
  currentSearch?: string;
}

export default function DateNavigator({
  date,
  prevDate,
  nextDate,
  currentFilter,
  currentSearch,
}: DateNavigatorProps) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-200 mb-4">
      <div className="flex items-center gap-2">
        <Link
          href={buildHref(prevDate, currentFilter, currentSearch)}
          className="w-8 h-8 flex items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 transition-colors text-lg"
          aria-label="전날"
        >
          ‹
        </Link>
        <span className="text-base font-semibold text-gray-800">
          {formatKorean(date)}
        </span>
        <Link
          href={buildHref(nextDate, currentFilter, currentSearch)}
          className="w-8 h-8 flex items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 transition-colors text-lg"
          aria-label="다음날"
        >
          ›
        </Link>
      </div>
      <Link
        href={`/todos/new?date=${date}`}
        className="px-4 py-1.5 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600 transition-colors"
      >
        + 새 할 일
      </Link>
    </div>
  );
}
