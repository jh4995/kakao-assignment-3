import { NextRequest, NextResponse } from "next/server";

// architecture.md §6: route.ts 역할 — HTTP 프록시 (생성 담당).
// 클라이언트가 FastAPI를 직접 호출하지 않는 이유:
//   1) BACKEND_URL을 서버에만 두어 브라우저에 노출하지 않음 (위험 4곳)
//   2) 같은 출처 /api 경유로 CORS 우회
//   3) 이후 인증·로깅 끼울 자리
// route.ts vs actions.ts 결정: 변경(POST) = route.ts (위험 2곳)
// architecture.md §9: BACKEND_URL — 접두사 없음, 서버 번들 전용 (위험 4곳: 브라우저 비노출).
const BACKEND_URL = process.env.BACKEND_URL!;

export async function POST(req: NextRequest) {
  const body = await req.json();

  const res = await fetch(`${BACKEND_URL}/todos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  // 백엔드 응답 status·body를 클라이언트에 그대로 반환 (201 or 422)
  return NextResponse.json(data, { status: res.status });
}
