"use client";

// architecture.md §4: Client Component — 인터랙션(토글·삭제) 필요 (위험 1곳).
// 데이터 fetch는 Server(page.tsx)가 담당하고 initialTodos를 props로 받음.
// architecture.md §8: useOptimistic + useTransition으로 인라인 토글·삭제 낙관적 처리.
// - addOptimistic → UI 즉시 반영 (OP-001)
// - 실패 시 optimistic 상태는 base(initialTodos)로 자동 롤백 + 토스트 (OP-002)
// - 성공 시 router.refresh()로 서버 데이터와 동기화 (ST-001)

import { useOptimistic, useTransition, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import Link from "next/link";
import { TodoResponse } from "../lib/types";
import Toast from "./Toast";

interface TodoListClientProps {
  initialTodos: TodoResponse[];
  selectedDate: string;
}

type OptimisticAction =
  | { type: "toggle"; id: number; completed: boolean }
  | { type: "delete"; id: number };

function reducer(state: TodoResponse[], action: OptimisticAction): TodoResponse[] {
  if (action.type === "toggle") {
    return state.map((t) =>
      t.id === action.id ? { ...t, completed: action.completed } : t
    );
  }
  return state.filter((t) => t.id !== action.id);
}

export default function TodoListClient({ initialTodos, selectedDate }: TodoListClientProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [optimisticTodos, addOptimistic] = useOptimistic(initialTodos, reducer);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleToggle = (todo: TodoResponse) => {
    startTransition(async () => {
      addOptimistic({ type: "toggle", id: todo.id, completed: !todo.completed });
      try {
        await axios.put(`/api/todos/${todo.id}`, { completed: !todo.completed });
        // Next.js 15 미캐싱: router.refresh()로 Server Component 재렌더 (위험 3곳, ST-001)
        router.refresh();
      } catch {
        // 실패: optimistic 상태가 base(initialTodos)로 자동 롤백됨 (OP-002)
        showToast("완료 상태 변경에 실패했습니다.");
      }
    });
  };

  const handleDelete = (id: number) => {
    startTransition(async () => {
      addOptimistic({ type: "delete", id });
      try {
        await axios.delete(`/api/todos/${id}`);
        router.refresh();
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 404) {
          // RS-001: 이미 삭제된 항목 — 목록만 갱신
          showToast("이미 삭제된 항목입니다.");
          router.refresh();
        } else {
          showToast("삭제에 실패했습니다.");
        }
      }
    });
  };

  // error-cases.md RS-002: 0건은 에러가 아닌 빈 상태 UI
  if (optimisticTodos.length === 0) {
    return (
      <p className="text-center text-gray-400 py-12 text-sm">
        이 날에 할 일이 없습니다.
      </p>
    );
  }

  return (
    <>
      {toastMsg && <Toast message={toastMsg} onClose={() => setToastMsg(null)} />}
      <ul className="space-y-2">
        {optimisticTodos.map((todo) => (
          <li
            key={todo.id}
            className="flex items-center gap-3 p-3 bg-white border rounded-lg shadow-sm"
          >
            <button
              type="button"
              onClick={() => handleToggle(todo)}
              className={`w-5 h-5 rounded-full border-2 shrink-0 transition-colors ${
                todo.completed
                  ? "bg-blue-500 border-blue-500"
                  : "border-gray-300 hover:border-blue-400"
              }`}
              aria-label={todo.completed ? "완료 취소" : "완료"}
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
            <button
              type="button"
              onClick={() => handleDelete(todo.id)}
              className="text-xs text-red-400 hover:text-red-600 transition-colors"
            >
              삭제
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
