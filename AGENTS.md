# AGENTS.md

이 프로젝트(kakao-assignment-3)에서 코드를 생성·수정하는 모든 에이전트가 따르는 **단일 규칙 소스**다.
구현 전 반드시 `docs/`를 먼저 읽는다.

## 0. 프로젝트 개요

2차 React(Vite)+localStorage Todo를 **Next.js 15 App Router(frontend) + FastAPI(backend)** 풀스택으로 재구성한다.
데이터 소유권: 브라우저 → 서버(SQLite). 데이터 흐름: 클라이언트-서버 왕복.

## 1. 기술 스택·버전 제약 (임의 변경 금지)

| 영역 | 스택 |
|---|---|
| Frontend | Next.js v15+, React v18+, TypeScript v5, Tailwind CSS v4, Axios |
| Backend | FastAPI v0.111+, Uvicorn, SQLAlchemy 2.x, SQLite, Pydantic v2 |

- create-next-app 옵션: TypeScript Yes / ESLint Yes / Tailwind Yes / `src/` **No** / App Router Yes / Turbopack No / import alias No.
- 임의로 라이브러리(상태관리, ORM 등)를 추가하지 않는다. 추가가 필요하면 먼저 제안한다.

## 2. 작업 시작 규칙

1. 관련 `docs/` 문서를 먼저 읽는다.
   - 데이터 형태 → `docs/data-model.md`
   - 엔드포인트·프록시 → `docs/api-contract.md`
   - 구조·Server/Client·흐름 → `docs/architecture.md`
   - 에러 처리 → `docs/error-cases.md`
2. **작은 단위로** 구현한다. 한 번에 한 기능.
3. 아래 "위험 4곳"은 통째로 작성하지 말고, **무엇을/왜 그렇게 했는지 주석으로 남긴다.**

## 3. 핵심 설계 규칙 (docs 요약)

- **Server/Client**: 기본은 Server. 인터랙션이 필요한 잎 컴포넌트만 `"use client"`. `error.tsx`는 Client 필수.
- **URL 파라미터 방식**: `date`/`filter`/`search`는 `searchParams`로 관리. 이동은 `<Link>`.
- **읽기 vs 변경**:
  - 읽기(목록·단건·주간집계) → `actions.ts`에서 `BACKEND_URL`로 native `fetch` 직접 호출, Server Component에서 await.
  - 변경(생성·수정·삭제) → Client가 **Axios**로 `/api/...`(route.ts) 호출 → 프록시 → 성공 후 `router.refresh()`.
  - 주간뷰 카운트는 `GET /todos/summary`(서버 `GROUP BY` 집계, 필터/검색 무관)에서 받는다.
- **낙관적 업데이트(B-2)**: 목록의 인라인 토글·삭제는 React 19 `useOptimistic` + `useTransition`으로 UI를 즉시 반영하고, 실패 시 자동 롤백 + 토스트. 성공 시 `router.refresh()`로 서버와 동기화. 목록 뷰(`TodoListClient`)는 Client지만 데이터 fetch는 Server(`page.tsx`)가 한다. 생성·수정은 별도 페이지 이동이라 낙관적 처리 대상이 아니다.
- **검증**: 클라는 경고만(막지 않음), 서버 Pydantic이 최종 거절(422).
- **환경변수**: `BACKEND_URL`(서버 전용, 접두사 X), `NEXT_PUBLIC_API_URL`(클라용). 실제 백엔드 주소는 절대 `NEXT_PUBLIC_`로 노출하지 않는다. URL 하드코딩 금지.

## 4. 위험 4곳 (반드시 주석으로 설명, 직접 검토 대상)

1. **Server/Client 경계** — 왜 이 컴포넌트가 Server/Client인지.
2. **route.ts vs actions.ts** — 왜 이 작업이 프록시/직접 호출인지.
3. **Next 15 캐싱** — `fetch`·GET Route Handler·네비게이션은 **기본 미캐싱**(v14와 반대). 변경 후 갱신은 `router.refresh()`. 임의로 `force-cache` 넣지 않는다.
4. **`NEXT_PUBLIC_` 노출** — 접두사 붙은 값은 클라이언트 번들에 포함되어 브라우저에 노출됨.

## 5. 코드 컨벤션

- TypeScript: `any` 지양, 응답 타입은 `docs/data-model.md`의 `TodoResponse`와 일치시킨다.
- 한글 입력창의 Enter는 `!e.nativeEvent.isComposing` 체크 필수(IME 조합, error-cases UI-001).
- create-next-app 보일러플레이트(샘플 page 내용, 미사용 에셋)는 정리한다.
- 같은 규칙(예: 길이 200)은 상수로 공유해 클라/서버 불일치를 막는다.

## 6. 커밋 컨벤션 (2차 계승)

형식: `type: 설명` (한글). type: `docs`, `chore`, `feat`, `refactor`, `fix`. 도전 과제는 `[도전]` 접두사.
각 커밋은 **브라우저 동작 확인 후** 찍는다. 계획된 순서:

```
docs:  설계 문서 및 AGENTS/CLAUDE 가이드 추가
chore: 프로젝트 구조 생성 (frontend/backend 분리)
chore: FastAPI 백엔드 세팅
feat:  Todo 모델 및 DB 설정
feat:  Todo CRUD API 구현
chore: Next.js + Tailwind 세팅 및 보일러플레이트 정리
feat:  Todo 목록 페이지 구현 (Server Component)
feat:  Todo 생성·수정 페이지 구현 (Client Component)
feat:  loading·error 페이지 구현
feat:  API Route(route.ts) 프록시 구현
feat:  Server Actions 및 프론트-백 연동
refactor: 하드코딩 URL 환경변수로 분리
feat:  [도전] URL 파라미터 기반 상태 필터링
feat:  [도전] 서버 기반 Todo 검색 구현
```

## 7. 검증 워크플로우

각 단위 구현 후:
1. 브라우저(`localhost:3000`) / API 문서(`localhost:8000/docs`)에서 직접 동작 확인.
2. 위험 4곳은 "왜 이렇게 동작하는지" 스스로 설명 가능한지 점검.
3. 통과하면 해당 단위로 커밋.
4. Issue 템플릿에 진행 태스크 기록.
