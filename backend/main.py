from datetime import datetime, timezone
from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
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
