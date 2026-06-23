"use client";

// architecture.md §4: 에러 바운더리는 "use client" 필수 (위험 1곳).
// error-cases.md NW-001/002: 읽기 실패(백엔드 다운·5xx) 시 이 컴포넌트가 잡아 "다시 시도" 제공.
// reset()은 Server Component를 다시 렌더링 시도 (데이터 재fetch).

import { useEffect } from "react";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    // 에러 로깅 (추후 외부 로깅 서비스 연결 지점)
    console.error(error);
  }, [error]);

  return (
    <main className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="text-gray-500 text-sm">
          데이터를 불러오는 데 실패했습니다.
        </p>
        <p className="text-gray-400 text-xs">{error.message}</p>
        <button
          type="button"
          onClick={reset}
          className="px-5 py-2 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600 transition-colors"
        >
          다시 시도
        </button>
      </div>
    </main>
  );
}
