# 아키텍처 (architecture.md)

> 결정 ①②③ 반영. 전체 구조, 책임 분배, Server/Client 경계, 데이터 흐름을 정의한다.

## 1. 개요

2차의 React(Vite) + localStorage Todo를 **Next.js 15 App Router(프론트) + FastAPI(백)** 풀스택으로 재구성한다.
핵심 변화: 데이터 소유권이 브라우저(localStorage)에서 **서버(DB)**로 이동하고, 데이터 흐름이 단방향에서 **클라이언트-서버 왕복**으로 바뀐다.

## 2. 디렉토리 구조 (루트에서 Claude Code 실행)

```
kakao-assignment-3/
├── AGENTS.md          # 단일 규칙 소스(이 프로젝트의 컨벤션·제약)
├── CLAUDE.md          # AGENTS.md를 참조
├── docs/              # 설계 지식 베이스(본 문서들)
├── frontend/          # Next.js 15 App Router
│   └── app/
│       ├── api/todos/route.ts            # POST 프록시
│       ├── api/todos/[todoId]/route.ts   # PUT/DELETE 프록시
│       ├── actions.ts                    # 읽기(직접 fetch) 서버 함수
│       ├── lib/types.ts                   # 공유 타입(Todo, TodoDateCount)
│       ├── todos/page.tsx                # 목록 (Server)
│       ├── todos/new/page.tsx            # 생성
│       ├── todos/[todoId]/page.tsx       # 수정
│       ├── todos/loading.tsx             # 로딩 (Server)
│       ├── todos/error.tsx               # 에러 (Client 필수)
│       ├── layout.tsx
│       └── page.tsx
└── backend/
    └── main.py        # FastAPI 단일 파일(모델·스키마·라우터·DB)
```

## 3. 책임 분배 (결정 ①)

| 기능 | 위치 | 비고 |
|---|---|---|
| 데이터 영속화 | 백엔드(SQLite) | 2차 localStorage 대체 |
| ID 생성 | 백엔드(DB auto-increment) | 2차 `crypto.randomUUID()` 대체 |
| CRUD 처리 | 백엔드 | 프론트는 호출만 |
| 필터링·검색 (도전) | 백엔드(DB 쿼리) | 클라 배열 필터 아님 |
| 렌더링 | 프론트 | Server/Client 구분(§4) |
| 사용자 인터랙션(입력·클릭) | 프론트(Client) | |
| 입력 1차 검증(UX) | 프론트 | 최종 검증은 서버 |

## 4. Server / Client Component 맵 (결정 ②)

방식 **(A) URL 파라미터**를 채택한다. `date`/`filter`/`search`를 `searchParams`로 관리하고, 목록 페이지(Server)가 그 값으로 서버에서 데이터를 가져온다.

| 파일/컴포넌트 | 종류 | 이유 |
|---|---|---|
| `layout.tsx` | Server | 인터랙션 없음 |
| `todos/loading.tsx` | Server | 정적 로딩 UI |
| `todos/error.tsx` | **Client** | 에러 바운더리는 `"use client"` 필수 |
| `todos/page.tsx` (목록) | Server | `searchParams`로 데이터 fetch 후 Client 목록에 props 전달 |
| `TodoListClient` (목록 렌더+인라인 변경) | **Client** | `useOptimistic`로 인라인 토글·삭제 낙관적 처리. `initialTodos`는 서버에서 props |
| `todos/new`, `todos/[todoId]` 페이지 | Server(shell) | 데이터 fetch는 서버, 폼은 Client 분리 |
| 생성/수정 폼, 토글·삭제 버튼 | Client | 입력·클릭 인터랙션 |
| 주간뷰(날짜 셀 클릭·키보드 이동) | Client | 인터랙션. 카운트는 `/todos/summary`에서 받아 props로 전달 |
| 날짜/필터 이동 | `<Link>` | URL 파라미터 변경으로 처리 |

> 원칙: **기본은 Server, 인터랙션이 필요한 잎(leaf)만 Client.** Client 경계를 가능한 한 아래로 내린다.

## 5. 데이터 흐름

### 읽기 (목록 + 주간 집계)
```
URL(?date=&filter=&search=) 변경(<Link>)
  → todos/page.tsx (Server) 가 searchParams 수신
  → actions.ts getTodos(...)     : BACKEND_URL/todos 로 native fetch (목록)
  → actions.ts getWeekSummary(...): BACKEND_URL/todos/summary 로 native fetch (주간 카운트)
  → 목록 + 주간뷰 배지 렌더
```

### 변경 ① 인라인 토글·삭제 (목록에서, 낙관적 업데이트)
```
TodoListClient (Client, useOptimistic)
  → startTransition 안에서:
      (1) addOptimistic(...)  : UI 즉시 반영(완료 토글/삭제)
      (2) Axios 로 '/api/todos/{id}' (PUT/DELETE) → route.ts → 프록시
  → 성공: router.refresh() 로 서버 데이터와 동기화
  → 실패: 낙관적 상태 자동 복원(롤백) + 토스트 알림
```

### 변경 ② 생성·수정 (별도 페이지)
```
new / [todoId] 페이지의 Client 폼
  → Axios 로 '/api/todos' 또는 '/api/todos/{id}' 호출 → route.ts → 프록시
  → 성공: /todos 로 이동(이동한 목록 페이지가 최신 데이터 fetch)
  → 실패: 페이지에 머물며 에러 메시지 표시
```

> 생성·수정은 별도 페이지로 이동하므로 낙관적 목록 삽입이 불필요하다. 낙관적 처리는 **목록 안에서 즉시 일어나는 토글·삭제**에만 적용한다.

## 6. route.ts vs actions.ts (결정 ③)

| | route.ts | actions.ts |
|---|---|---|
| 역할 | HTTP 프록시 | 서버 함수(직접 호출) |
| 담당 | 생성·수정·삭제 | 목록·단건 조회 |
| 호출 | Client에서 Axios로 `/api/todos` 호출 | Server Component에서 import 후 await |

> HTTP 클라이언트: 서버 읽기(actions.ts)는 native `fetch`, 클라이언트 변경 호출은 스택에 명시된 **Axios**를 쓴다. 공유 응답 타입은 `frontend/app/lib/types.ts`(`Todo`, `TodoDateCount`)에 두고 백/프론트가 같은 형태를 참조한다.

**클라이언트가 FastAPI를 직접 호출하지 않는 이유(=평가 포인트):**
1. 백엔드 URL 은닉 — `BACKEND_URL`이 서버에만 남는다(브라우저 비노출).
2. CORS 회피 — 같은 출처 `/api`로 가면 브라우저 CORS가 안 걸린다.
3. 확장 지점 — 이후 인증·로깅·응답 변환을 끼울 자리.

## 7. Next.js 15 캐싱 (반드시 인지)

- **Next 15는 `fetch`·GET Route Handler·클라이언트 네비게이션이 기본 미캐싱**이다(14는 기본 캐싱이라 정반대).
- 결과: 읽기는 기본적으로 항상 최신. "수정했는데 목록이 안 바뀌는" 14식 함정은 기본값에선 발생하지 않는다.
- 변경 직후 갱신은 **`router.refresh()`**(클라이언트)로 처리한다. (필요 시 Route Handler/Server Action에서 `revalidatePath`도 가능하나, 본 과제는 `router.refresh()`로 통일.)

## 8. 낙관적 업데이트 (결정 B-2)

- 인라인 토글·삭제는 React 19 **`useOptimistic` + `useTransition`**으로 처리한다(React 19는 Next 15에 기본 포함).
- 패턴:
  1. Server Component(`page.tsx`)가 목록을 fetch해 `TodoListClient`에 `initialTodos`로 전달.
  2. `const [optimistic, addOptimistic] = useOptimistic(initialTodos, reducer)`.
  3. `startTransition(async () => { addOptimistic(action); await axios...; router.refresh(); })`.
- **롤백**: 액션이 실패하면 optimistic 상태는 base 값(`initialTodos`)으로 자동 복원된다. 추가로 토스트로 실패를 알린다.
- 동기화: 성공 시 `router.refresh()`로 서버 데이터를 다시 받아 optimistic 상태가 실제 데이터로 대체된다.
- React 18 환경이라면 `useOptimistic` 대신 로컬 상태 스냅샷(이전 상태 보관 → 실패 시 복원)으로 동일 동작을 구현한다.

## 9. 환경변수 (결정 ⑥)

- `BACKEND_URL`(접두사 없음, 서버 전용): route.ts·actions.ts가 FastAPI 호출에 사용.
- `NEXT_PUBLIC_API_URL`(접두사 있음, 노출됨): 클라가 Next 프록시(`/api`) 호출에 사용. 내부 경로일 뿐이라 노출돼도 안전.
- 실제 백엔드 주소는 **절대 `NEXT_PUBLIC_`로 노출하지 않는다.**
