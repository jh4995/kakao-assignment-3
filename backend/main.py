from datetime import datetime, timezone
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func
from pydantic import BaseModel, Field
from sqlalchemy import Boolean, Column, DateTime, Integer, String, create_engine
from sqlalchemy.orm import Session, declarative_base, sessionmaker

# ── DB 설정 ──────────────────────────────────────────────────────────────────
SQLALCHEMY_DATABASE_URL = "sqlite:///./todos.db"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# ── SQLAlchemy 모델 (data-model.md §2) ───────────────────────────────────────
class Todo(Base):
    __tablename__ = "todos"

    id = Column(Integer, primary_key=True, index=True)
    content = Column(String, nullable=False)
    date = Column(String, nullable=False, index=True)   # 조회 필터에 자주 쓰여 index
    completed = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))


Base.metadata.create_all(bind=engine)


# ── Pydantic 스키마 (data-model.md §3) ───────────────────────────────────────
# 요청·응답 분리: 클라이언트가 id·created_at·updated_at을 보내지 않도록 강제

class TodoCreate(BaseModel):
    content: str = Field(min_length=1, max_length=200)
    date: str   # YYYY-MM-DD


class TodoUpdate(BaseModel):
    content: Optional[str] = Field(default=None, min_length=1, max_length=200)
    completed: Optional[bool] = None


class TodoResponse(BaseModel):
    id: int
    content: str
    date: str
    completed: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}   # ORM 객체 → 응답 변환


class TodoDateCount(BaseModel):
    date: str   # YYYY-MM-DD
    count: int


# ── FastAPI 앱 ────────────────────────────────────────────────────────────────
app = FastAPI()

# api-contract.md §6: 개발 중 localhost:3000 직접 접근(Swagger 등)을 위해 CORS 허용
# 브라우저 → 프록시(/api) → FastAPI 흐름이라 운영상 CORS는 불필요하지만 개발 편의용
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── DB 의존성 ─────────────────────────────────────────────────────────────────
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ── 엔드포인트 ────────────────────────────────────────────────────────────────

# GET /todos — 목록 조회 (api-contract.md §2)
# date·filter·search 모두 서버 DB 쿼리로 처리 (클라이언트 배열 필터링 금지)
@app.get("/todos", response_model=list[TodoResponse])
def list_todos(
    date: Optional[str] = None,
    filter: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Todo)
    if date:
        query = query.filter(Todo.date == date)
    if filter == "active":
        query = query.filter(Todo.completed == False)   # noqa: E712
    elif filter == "completed":
        query = query.filter(Todo.completed == True)    # noqa: E712
    if search:
        query = query.filter(Todo.content.contains(search))
    return query.order_by(Todo.created_at).all()


# GET /todos/summary — 날짜별 개수 집계 (api-contract.md §2, 주간뷰용)
# /todos/{id} 보다 먼저 정의해 "summary"가 정수 파라미터로 오인되지 않도록
# filter·search와 무관하게 항상 전체 기준 집계 (architecture.md §3)
@app.get("/todos/summary", response_model=list[TodoDateCount])
def get_summary(
    from_date: str = Query(alias="from"),
    to_date: str = Query(alias="to"),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Todo.date, func.count(Todo.id).label("count"))
        .filter(Todo.date >= from_date, Todo.date <= to_date)
        .group_by(Todo.date)
        .all()
    )
    return [TodoDateCount(date=r.date, count=r.count) for r in rows]


# GET /todos/{todo_id} — 단건 조회 (수정 페이지 초기값 로드용)
@app.get("/todos/{todo_id}", response_model=TodoResponse)
def get_todo(todo_id: int, db: Session = Depends(get_db)):
    todo = db.query(Todo).filter(Todo.id == todo_id).first()
    if not todo:
        raise HTTPException(status_code=404, detail="Todo not found")
    return todo


# POST /todos — 생성 (api-contract.md §2, 성공 201)
@app.post("/todos", response_model=TodoResponse, status_code=201)
def create_todo(body: TodoCreate, db: Session = Depends(get_db)):
    todo = Todo(content=body.content, date=body.date)
    db.add(todo)
    db.commit()
    db.refresh(todo)
    return todo


# PUT /todos/{todo_id} — 수정 (api-contract.md §2)
@app.put("/todos/{todo_id}", response_model=TodoResponse)
def update_todo(todo_id: int, body: TodoUpdate, db: Session = Depends(get_db)):
    todo = db.query(Todo).filter(Todo.id == todo_id).first()
    if not todo:
        raise HTTPException(status_code=404, detail="Todo not found")
    if body.content is not None:
        todo.content = body.content
    if body.completed is not None:
        todo.completed = body.completed
    db.commit()
    db.refresh(todo)
    return todo


# DELETE /todos/{todo_id} — 삭제 (api-contract.md §2, 성공 204 No Content)
@app.delete("/todos/{todo_id}", status_code=204)
def delete_todo(todo_id: int, db: Session = Depends(get_db)):
    todo = db.query(Todo).filter(Todo.id == todo_id).first()
    if not todo:
        raise HTTPException(status_code=404, detail="Todo not found")
    db.delete(todo)
    db.commit()
