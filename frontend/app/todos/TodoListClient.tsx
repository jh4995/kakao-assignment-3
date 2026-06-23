"use client";

// architecture.md §4: Client Component — 토글·삭제 인터랙션 필요 (위험 1곳).
// 데이터 fetch는 Server(page.tsx)가 담당하고 initialTodos를 props로 받음.
// 이 커밋에서는 렌더만. useOptimistic + Axios 연결은 Commit 6에서 추가.

import Link from "next/link";
import { TodoResponse } from "../lib/types";

interface TodoListClientProps {
  initialTodos: TodoResponse[];
  selectedDate: string;
}

export default function TodoListClient({ initialTodos, selectedDate }: TodoListClientProps) {
  // error-cases.md RS-002: 0건은 에러가 아닌 빈 상태 UI
  if (initialTodos.length === 0) {
    return (
      <p className="text-center text-gray-400 py-12 text-sm">
        이 날에 할 일이 없습니다.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {initialTodos.map((todo) => (
        <li
          key={todo.id}
          className="flex items-center gap-3 p-3 bg-white border rounded-lg shadow-sm"
        >
          {/* 토글 버튼 — Commit 6에서 Axios PUT 연결 */}
          <button
            type="button"
            className={`w-5 h-5 rounded-full border-2 flex-shrink-0 cursor-not-allowed ${
              todo.completed
                ? "bg-blue-500 border-blue-500"
                : "border-gray-300"
            }`}
            disabled
            aria-label={todo.completed ? "완료됨" : "미완료"}
          />
          <span
            className={`flex-1 text-sm ${
              todo.completed ? "line-through text-gray-400" : "text-gray-800"
            }`}
          >
            {todo.content}
          </span>
          <Link
            href={`/todos/${todo.id}?date=${selectedDate}`}
            className="text-xs text-gray-500 hover:text-blue-500 transition-colors"
          >
            수정
          </Link>
          {/* 삭제 버튼 — Commit 6에서 Axios DELETE 연결 */}
          <button
            type="button"
            className="text-xs text-red-400 hover:text-red-600 cursor-not-allowed"
            disabled
          >
            삭제
          </button>
        </li>
      ))}
    </ul>
  );
}
