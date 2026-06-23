"use client";

// architecture.md §4: Client Component — 입력·클릭 인터랙션 필요 (위험 1곳).
// 검증 경계: 클라는 경고만(막지 않음), 서버 Pydantic이 최종 거절(422) (data-model.md §4).
// architecture.md §5 변경 ②: Axios → /api/todos(route.ts) → 성공 시 /todos 이동, 실패 시 페이지 유지.
// route.ts vs actions.ts 결정: 변경(POST/PUT) = Axios → /api (위험 2곳).

import { useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { CONTENT_MAX_LENGTH } from "../lib/constants";

interface TodoFormProps {
  mode: "create" | "edit";
  defaultDate: string;
  initialContent?: string;
  todoId?: number;
}

export default function TodoForm({
  mode,
  defaultDate,
  initialContent = "",
  todoId,
}: TodoFormProps) {
  const router = useRouter();
  const [content, setContent] = useState(initialContent);
  const [date, setDate] = useState(defaultDate);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEmpty = content.trim().length === 0;
  const isTooLong = content.length > CONTENT_MAX_LENGTH;

  // UI-001: 한글 IME 조합 중 Enter는 문자 확정일 뿐 — 폼 제출로 이어지지 않도록 무시
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setServerError(null);
    setIsSubmitting(true);

    try {
      if (mode === "create") {
        // POST /api/todos → route.ts → FastAPI POST /todos
        await axios.post("/api/todos", { content, date });
      } else {
        // PUT /api/todos/{id} → route.ts → FastAPI PUT /todos/{id}
        await axios.put(`/api/todos/${todoId}`, { content });
      }
      // 성공: /todos 이동 (이동한 목록 페이지가 최신 데이터 fetch)
      router.push(`/todos?date=${date}`);
    } catch (err) {
      // 실패: 페이지 유지 + 에러 메시지 표시 (architecture.md §5 변경 ②)
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 422) {
          // VL: Pydantic 검증 실패 — detail 메시지 표시
          const detail = err.response.data?.detail;
          setServerError(
            Array.isArray(detail)
              ? detail.map((d: { msg: string }) => d.msg).join(", ")
              : "입력값을 확인해주세요. (422)"
          );
        } else {
          setServerError("저장에 실패했습니다. 다시 시도해주세요.");
        }
      } else {
        setServerError("알 수 없는 오류가 발생했습니다.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* 내용 입력 */}
      <div className="space-y-1">
        <label htmlFor="content" className="text-sm font-medium text-gray-700">
          내용
        </label>
        <input
          id="content"
          type="text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="할 일을 입력하세요"
          className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          autoFocus
        />
        {/* 글자 수 표시 */}
        <p
          className={`text-xs text-right ${
            isTooLong ? "text-red-500" : "text-gray-400"
          }`}
        >
          {content.length} / {CONTENT_MAX_LENGTH}
        </p>
        {/* VL-001: 빈 값 경고 (막지 않음) */}
        {isEmpty && content.length > 0 && (
          <p className="text-xs text-amber-500">공백만으로는 저장할 수 없습니다.</p>
        )}
        {/* VL-002: 길이 초과 경고 (막지 않음) */}
        {isTooLong && (
          <p className="text-xs text-red-500">
            내용은 {CONTENT_MAX_LENGTH}자를 초과할 수 없습니다.
          </p>
        )}
      </div>

      {/* 날짜 입력 */}
      <div className="space-y-1">
        <label htmlFor="date" className="text-sm font-medium text-gray-700">
          날짜
        </label>
        <input
          id="date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>

      {/* 서버 에러 메시지 (422 / NW 오류) */}
      {serverError && (
        <p className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2">
          {serverError}
        </p>
      )}

      <div className="flex gap-3 pt-2">
        {/* UI-002: blur 시 버튼이 사라지는 충돌 방지 — onMouseDown preventDefault */}
        <button
          type="submit"
          onMouseDown={(e) => e.preventDefault()}
          disabled={isSubmitting}
          className="flex-1 py-2 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600 disabled:opacity-50 transition-colors"
        >
          {isSubmitting ? "저장 중..." : mode === "create" ? "추가" : "수정"}
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => router.push(`/todos?date=${date}`)}
          className="flex-1 py-2 border text-sm rounded-lg hover:bg-gray-50 transition-colors"
        >
          취소
        </button>
      </div>
    </form>
  );
}
