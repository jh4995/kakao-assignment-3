import { getTodos, getWeekSummary } from "../actions";
import DateNavigator from "./DateNavigator";
import FilterTabs from "./FilterTabs";
import SearchBar from "./SearchBar";
import TodoListClient from "./TodoListClient";
import WeekCalendar from "./WeekCalendar";

// architecture.md §4: Server Component — "use client" 없음 (위험 1곳).
// searchParams로 date를 받아 actions.ts에서 데이터 fetch 후 Client 컴포넌트에 props 전달.
// 데이터 fetch는 여기서만. 클라이언트는 렌더·인터랙션만 담당.

// toISOString()은 UTC 변환으로 UTC+ 타임존에서 날짜가 하루 밀림 → 로컬 날짜로 직접 포맷
function toLocalDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getWeekRange(dateStr: string): { from: string; to: string; dates: string[] } {
  // 로컬 자정 기준으로 파싱해 타임존 오프셋 문제 방지
  const date = new Date(`${dateStr}T00:00:00`);
  const sunday = new Date(date);
  sunday.setDate(date.getDate() - date.getDay());

  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + i);
    return toLocalDateStr(d);
  });

  return { from: dates[0], to: dates[6], dates };
}

interface PageProps {
  // Next.js 15: searchParams는 Promise (v14와 다름)
  searchParams: Promise<{ date?: string; filter?: string; search?: string }>;
}

export default async function TodosPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const today = toLocalDateStr(new Date());
  const date = params.date ?? today;

  const { from, to, dates } = getWeekRange(date);

  // 전날/다음날 계산 (DateNavigator용)
  const prevDate = new Date(`${date}T00:00:00`);
  prevDate.setDate(prevDate.getDate() - 1);
  const nextDate = new Date(`${date}T00:00:00`);
  nextDate.setDate(nextDate.getDate() + 1);

  const [todos, summary] = await Promise.all([
    getTodos(date, params.filter, params.search),
    getWeekSummary(from, to),
  ]);

  return (
    <main className="max-w-2xl mx-auto px-4 py-8">
      {/* 페이지 헤더 */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Todo</h1>
        <p className="text-sm text-gray-500 mt-1">날짜별로 할 일을 관리하세요</p>
      </div>

      {/* filter·search를 전달해 날짜 이동 시 현재 상태 유지 (OP-003) */}
      <WeekCalendar
        dates={dates}
        summary={summary}
        selectedDate={date}
        currentFilter={params.filter}
        currentSearch={params.search}
      />

      {/* 날짜 네비게이터 — 한국어 날짜 + 전날/다음날 + 새 할 일 버튼 */}
      <DateNavigator
        date={date}
        prevDate={toLocalDateStr(prevDate)}
        nextDate={toLocalDateStr(nextDate)}
        currentFilter={params.filter}
        currentSearch={params.search}
      />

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
