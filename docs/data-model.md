# 데이터 모델 (data-model.md)

> 결정 ④·⑤ 반영. Todo 엔티티의 단일 정의와 검증 책임 경계를 명시한다.
> 이 문서가 백엔드 SQLAlchemy 모델·Pydantic 스키마와 프론트 타입의 **source of truth**다.

## 1. Todo 엔티티

| 필드 | 타입 | 생성 주체 | 설명 |
|---|---|---|---|
| `id` | int | **DB(자동 증가)** | PK. 2차의 `crypto.randomUUID()`에서 DB auto-increment로 이동 |
| `content` | str | 사용자 입력 | 할 일 내용. 빈 문자열·공백만 불가 |
| `date` | str(`YYYY-MM-DD`) | 프론트(선택된 날짜) | 해당 Todo가 속한 날짜 |
| `completed` | bool | DB(기본 `false`) | 완료 여부. 2차의 `status` enum을 bool로 단순화 |
| `created_at` | datetime | **DB** | 생성 시각 |
| `updated_at` | datetime | **DB** | 수정 시각 |

- `id`, `created_at`, `updated_at`은 **서버가 생성**한다. 클라이언트는 보내지 않는다.
- `date`는 프론트가 `YYYY-MM-DD` 문자열로 전달한다(주간뷰 선택 날짜).

## 2. SQLAlchemy 모델 (backend/main.py)

```python
class Todo(Base):
    __tablename__ = "todos"
    id = Column(Integer, primary_key=True, index=True)
    content = Column(String, nullable=False)
    date = Column(String, nullable=False, index=True)   # 'YYYY-MM-DD'
    completed = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
```

- `date`는 조회 필터에 자주 쓰이므로 `index=True`.

## 3. Pydantic 스키마 (요청/응답 분리)

```python
class TodoCreate(BaseModel):
    content: str = Field(min_length=1, max_length=200)
    date: str  # 'YYYY-MM-DD' (패턴 검증 권장)

class TodoUpdate(BaseModel):
    content: str | None = Field(default=None, min_length=1, max_length=200)
    completed: bool | None = None

class TodoResponse(BaseModel):
    id: int
    content: str
    date: str
    completed: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}   # ORM 객체 → 응답 변환


class TodoDateCount(BaseModel):
    date: str   # 'YYYY-MM-DD'
    count: int
```

- 요청(`TodoCreate`/`TodoUpdate`)과 응답(`TodoResponse`)을 **반드시 분리**한다. 응답에만 있는 필드(`id`, 시각)를 요청에서 받지 않기 위함.
- `TodoDateCount`는 주간뷰 집계(`GET /todos/summary`) 응답용. 프론트 공유 타입(`app/lib/types.ts`)과 형태를 일치시킨다.

## 4. 검증 책임 경계 (결정 ⑤)

2차의 "이중 검증 중복"을 피하기 위해 책임을 나눈다.

- **클라이언트(UX 1차 방어)**: 빈 값·길이 초과 시 **즉시 경고만** 표시한다. 막지 않는다.
- **서버(Pydantic, 최종 진실)**: 실제 거절은 서버가 한다. 검증 실패 시 `422`를 반환한다.
- 프론트는 서버의 `422` 응답을 받아 사용자에게 메시지를 보여준다.

> 원칙: "클라는 안내, 서버는 결정." 같은 규칙(길이 200자 등)을 양쪽에 둘 때 **숫자를 상수로 공유**해 불일치를 막는다.
