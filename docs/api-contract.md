# API 계약 (api-contract.md)

> 결정 ③·⑥ 반영. FastAPI 엔드포인트와 Next.js 프록시(`/api`) 계약을 정의한다.
> 요청/응답 본문 형태는 [data-model.md](./data-model.md)를 따른다.

## 1. 두 계층

```
[브라우저]
   │  (읽기) Server Component → actions.ts → native fetch (직접)
   │  (변경) Client → Axios → '/api/...' → route.ts → 프록시
   ▼
[Next 서버]  BACKEND_URL=http://localhost:8000
   ▼
[FastAPI]   /todos CRUD + /todos/summary
```

- **읽기(목록·단건·집계)**: `actions.ts`의 함수가 `BACKEND_URL`로 **native fetch** 직접 호출. Server Component에서 await.
- **변경(생성·수정·삭제)**: Client가 **Axios**로 `/api/todos`(route.ts) 호출 → route.ts가 `BACKEND_URL`로 프록시.

> HTTP 클라이언트 규약: 서버 읽기는 Next가 확장한 native `fetch`(Server Component 관용), 클라이언트 변경 호출은 스택에 명시된 **Axios**를 사용한다.

## 2. FastAPI 엔드포인트

| Method | URL | 설명 | 성공 코드 |
|---|---|---|---|
| GET | `/todos` | 목록 조회 (쿼리로 필터) | 200 |
| GET | `/todos/summary` | 날짜별 개수 집계 (주간뷰) | 200 |
| POST | `/todos` | 생성 | 201 |
| PUT | `/todos/{id}` | 수정 | 200 |
| DELETE | `/todos/{id}` | 삭제 | 204 |

### GET /todos 쿼리 파라미터

| 파라미터 | 예시 | 설명 |
|---|---|---|
| `date` | `2026-06-22` | 특정 날짜의 Todo만 |
| `filter` | `active` \| `completed` | (도전) 상태 필터. 미지정=전체 |
| `search` | `회의` | (도전) 내용 키워드 검색 |

- **필터링·검색은 모두 서버(DB 쿼리)에서 처리**한다. 클라이언트 배열 필터링이 아니다.

### GET /todos/summary 쿼리 파라미터 (결정: 선택지 2)

| 파라미터 | 예시 | 설명 |
|---|---|---|
| `from` | `2026-06-21` | 주의 시작(일요일) |
| `to` | `2026-06-27` | 주의 끝(토요일) |

- 서버가 `GROUP BY date COUNT(*)`로 날짜별 개수만 반환한다(객체 전체 전송 X).
- **필터/검색과 무관**하다. 주간뷰는 "그 날짜에 할 일이 있나"를 보여주는 달력 개요이므로 항상 전체 기준으로 센다.
- 응답: `TodoDateCount[]` → `[{ "date": "2026-06-22", "count": 3 }, ...]`

### 응답 형태

- 목록: `TodoResponse[]`
- 단건/생성/수정: `TodoResponse`
- 집계: `TodoDateCount[]`
- 삭제: 본문 없음(204)

## 3. 상태 코드 규약

| 코드 | 상황 |
|---|---|
| 200 / 201 / 204 | 정상 (조회·수정 / 생성 / 삭제) |
| 404 | 존재하지 않는 `id` 수정·삭제 |
| 422 | Pydantic 검증 실패 (빈 내용, 길이 초과 등) |
| 500 | 서버 내부 오류 |

## 4. Next 프록시 라우트

| route 파일 | 처리 메서드 |
|---|---|
| `app/api/todos/route.ts` | POST (생성) |
| `app/api/todos/[todoId]/route.ts` | PUT, DELETE (수정·삭제) |

- 주어진 스켈레톤엔 `api/todos/route.ts`만 있으나, id가 필요한 PUT/DELETE를 위해 `[todoId]/route.ts`를 추가한다.
- route.ts는 받은 요청을 `BACKEND_URL`로 그대로 전달하고, 백엔드 응답 코드·본문을 클라이언트로 반환한다.

## 5. 읽기 실패 처리

- `actions.ts`의 읽기 함수는 응답이 2xx가 아니면 **throw**한다. 그래야 Server Component 렌더 중 에러가 `todos/error.tsx`(Client 바운더리)로 전파된다.
- 변경 호출(Axios)은 실패 시 `catch`에서 사용자 알림 + (낙관적 업데이트 채택 시) 상태 롤백.

## 6. CORS

- 브라우저가 FastAPI를 **직접 호출하지 않으므로**(프록시 경유) 운영상 CORS는 최소화된다.
- 단, 개발 중 `localhost:8000/docs` 등 직접 접근을 위해 FastAPI에 `CORSMiddleware`로 `http://localhost:3000` 허용을 설정해 둔다.

## 7. 변경 후 데이터 갱신 (Next 15 주의)

- Next 15는 `fetch`·GET Route Handler·클라이언트 네비게이션이 **기본 미캐싱**이다(14와 반대).
- 따라서 읽기는 기본적으로 항상 최신이다.
- 생성·수정·삭제 성공 후에는 클라이언트에서 **`router.refresh()`**를 호출해 Server Component를 다시 렌더(목록·집계 재조회)한다.

## 8. 검색 요청 최적화 (도전 미션)

- 검색창 입력마다 API를 호출하면 요청이 폭주하므로, 클라이언트에서 **debounce(약 300ms)** 후에 `?search=` URL 파라미터를 갱신한다.
- URL이 바뀌면 Server Component가 새 `searchParams`로 서버 검색을 1회 수행한다.
