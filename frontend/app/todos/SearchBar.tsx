"use client";

// architecture.md §4: Client Component — 입력 인터랙션 필요 (위험 1곳).
// api-contract.md §8: 입력마다 API 호출 방지 — debounce 300ms 후 URL ?search= 갱신.
// URL이 바뀌면 Server Component(page.tsx)가 새 searchParams로 서버 검색 1회 수행.
// router.replace 사용: 검색어마다 history 스택 쌓지 않음.

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const DEBOUNCE_MS = 300;

export default function SearchBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(searchParams.get("search") ?? "");
  const isFirst = useRef(true);
  // 최신 searchParams를 debounce 콜백 안에서 읽기 위한 ref
  const paramsRef = useRef(searchParams);
  paramsRef.current = searchParams;

  useEffect(() => {
    // 마운트 시 초기값으로 즉시 URL 변경하지 않음
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }

    const t = setTimeout(() => {
      const next = new URLSearchParams(paramsRef.current.toString());
      if (value.trim()) {
        next.set("search", value.trim());
      } else {
        next.delete("search");
      }
      router.replace(`/todos?${next.toString()}`);
    }, DEBOUNCE_MS);

    return () => clearTimeout(t);
  }, [value, router]);

  return (
    <input
      type="search"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      placeholder="할 일 검색..."
      className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
      aria-label="할 일 검색"
    />
  );
}
