import { NextRequest, NextResponse } from "next/server";

// architecture.md §6: route.ts 역할 — HTTP 프록시 (수정·삭제 담당).
// BACKEND_URL이 서버에만 존재 → 브라우저 노출 없음 (위험 4곳).
// route.ts vs actions.ts 결정: 변경(PUT·DELETE) = route.ts (위험 2곳)
// architecture.md §9: BACKEND_URL — 접두사 없음, 서버 번들 전용 (위험 4곳: 브라우저 비노출).
const BACKEND_URL = process.env.BACKEND_URL!;

// Next.js 15: Route Handler params도 Promise
type Context = { params: Promise<{ todoId: string }> };

export async function PUT(req: NextRequest, { params }: Context) {
  const { todoId } = await params;
  const body = await req.json();

  const res = await fetch(`${BACKEND_URL}/todos/${todoId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  // 백엔드 응답 status·body를 그대로 반환 (200 or 404 or 422)
  return NextResponse.json(data, { status: res.status });
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  const { todoId } = await params;

  const res = await fetch(`${BACKEND_URL}/todos/${todoId}`, {
    method: "DELETE",
  });

  // DELETE 성공: 204 No Content (body 없음)
  if (res.status === 204) {
    return new NextResponse(null, { status: 204 });
  }

  // 404 등 실패: 백엔드 에러 body를 그대로 반환
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
