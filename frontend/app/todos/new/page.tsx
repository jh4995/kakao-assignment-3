import TodoForm from "../TodoForm";

// architecture.md §4: Server shell — 데이터 fetch 없음, date 전달만.
// 폼 인터랙션은 TodoForm(Client)이 담당 (위험 1곳).

interface PageProps {
  // Next.js 15: searchParams는 Promise
  searchParams: Promise<{ date?: string }>;
}

export default async function NewTodoPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const today = new Date().toISOString().slice(0, 10);
  const defaultDate = params.date ?? today;

  return (
    <main className="max-w-lg mx-auto px-4 py-8">
      <h1 className="text-lg font-semibold text-gray-800 mb-6">새 할 일</h1>
      <TodoForm mode="create" defaultDate={defaultDate} />
    </main>
  );
}
