import { TodoResponse, TodoDateCount } from "./lib/types";

// architecture.md §6: 읽기는 actions.ts에서 native fetch로 BACKEND_URL 직접 호출.
// route.ts vs actions.ts 결정: 읽기 = actions.ts (Server Component에서 import 후 await).
// Axios가 아닌 native fetch 사용 — Next.js가 확장한 Server Component 관용.
// architecture.md §9: BACKEND_URL — 접두사 없음, 서버 번들 전용 (위험 4곳: 브라우저 비노출).
const BACKEND_URL = process.env.BACKEND_URL!;

export async function getTodos(
  date: string,
  filter?: string,
  search?: string
): Promise<TodoResponse[]> {
  const params = new URLSearchParams({ date });
  if (filter && filter !== "all") params.set("filter", filter);
  if (search) params.set("search", search);

  const res = await fetch(`${BACKEND_URL}/todos?${params}`);
  // api-contract.md §5: 2xx 아닐 시 throw → todos/error.tsx 바운더리로 전파
  if (!res.ok) throw new Error(`getTodos failed: ${res.status}`);
  return res.json();
}

export async function getWeekSummary(
  from: string,
  to: string
): Promise<TodoDateCount[]> {
  const params = new URLSearchParams({ from, to });
  const res = await fetch(`${BACKEND_URL}/todos/summary?${params}`);
  if (!res.ok) throw new Error(`getWeekSummary failed: ${res.status}`);
  return res.json();
}

export async function getTodo(id: number): Promise<TodoResponse> {
  const res = await fetch(`${BACKEND_URL}/todos/${id}`);
  if (!res.ok) throw new Error(`getTodo failed: ${res.status}`);
  return res.json();
}
