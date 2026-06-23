import Link from "next/link";
import { getTodos, getWeekSummary } from "../actions";
import FilterTabs from "./FilterTabs";
import SearchBar from "./SearchBar";
import TodoListClient from "./TodoListClient";
import WeekCalendar from "./WeekCalendar";

// architecture.md §4: Server Component — "use client" 없음 (위험 1곳).
// searchParams로 date를 받아 actions.ts에서 데이터 fetch 후 Client 컴포넌트에 props 전달.
// 데이터 fetch는 여기서만. 클라이언트는 렌더·인터랙션만 담당.

function getWeekRange(dateStr: string): { from: string; to: string; dates: string[] } {
  // 로컬 자정 기준으로 파싱해 타임존 오프셋 문제 방지
  const date = new Date(`${dateStr}T00:00:00`);
  const sunday = new Date(date);
  sunday.setDate(date.getDate() - date.getDay());

  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + i);
    return d.toISOString().slice(0, 10);
  });

  return { from: dates[0], to: dates[6], dates };
}

interface PageProps {
  // Next.js 15: searchParams는 Promise (v14와 다름)
  searchParams: Promise<{ date?: string; filter?: string; search?: string }>;
}

export default async function TodosPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const today = new Date().toISOString().slice(0, 10);
  const date = params.date ?? today;

  const { from, to, dates } = getWeekRange(date);

  const [todos, summary] = await Promise.all([
    getTodos(date, params.filter, params.search),
    getWeekSummary(from, to),
  ]);

  return (
    <main className="max-w-2xl mx-auto px-4 py-6">
      {/* filter·search를 전달해 날짜 이동 시 현재 상태 유지 (OP-003) */}
      <WeekCalendar
        dates={dates}
        summary={summary}
        selectedDate={date}
        currentFilter={params.filter}
        currentSearch={params.search}
      />

      <div className="flex items-center justify-between mt-6 mb-3">
        <h1 className="text-lg font-semibold text-gray-800">{date}</h1>
        <Link
          href={`/todos/new?date=${date}`}
          className="px-4 py-2 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600 transition-colors"
        >
          + 새 할 일
        </Link>
      </div>

      {/* [도전] 검색창 — debounce 후 URL ?search= 갱신, Server Component 재렌더 */}
      <SearchBar />

      <div className="mt-3">
        {/* [도전] 상태 필터 탭 */}
        <FilterTabs selectedDate={date} currentFilter={params.filter} currentSearch={params.search} />
      </div>

      <div className="mt-3">
        <TodoListClient initialTodos={todos} selectedDate={date} />
      </div>
    </main>
  );
}
