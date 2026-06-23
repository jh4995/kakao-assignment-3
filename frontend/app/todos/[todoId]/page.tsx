import { getTodo } from "../../actions";
import TodoForm from "../TodoForm";

// architecture.md §4: Server shell — getTodo로 기존 값을 fetch한 뒤 TodoForm(Client)에 전달.
// 404 등 읽기 실패는 throw로 todos/error.tsx 바운더리에 전파 (api-contract.md §5).
// 폼 인터랙션은 TodoForm(Client)이 담당 (위험 1곳).

interface PageProps {
  // Next.js 15: params, searchParams 모두 Promise
  params: Promise<{ todoId: string }>;
  searchParams: Promise<{ date?: string }>;
}

export default async function EditTodoPage({ params, searchParams }: PageProps) {
  const { todoId } = await params;
  const { date } = await searchParams;
  const today = new Date().toISOString().slice(0, 10);

  const todo = await getTodo(Number(todoId));

  return (
    <main className="max-w-lg mx-auto px-4 py-8">
      <h1 className="text-lg font-semibold text-gray-800 mb-6">할 일 수정</h1>
      <TodoForm
        mode="edit"
        defaultDate={date ?? todo.date ?? today}
        initialContent={todo.content}
        todoId={todo.id}
      />
    </main>
  );
}
