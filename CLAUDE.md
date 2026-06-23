# CLAUDE.md

이 프로젝트의 규칙은 **[AGENTS.md](./AGENTS.md)가 단일 소스**다. 항상 그 규칙을 따른다.

## 작업 전
- 구현 전 `AGENTS.md`와 관련 `docs/` 문서(`architecture.md`, `api-contract.md`, `data-model.md`, `error-cases.md`)를 먼저 읽는다.
- 한 번에 한 기능씩, 작은 단위로 진행한다.

## 특히 주의 (AGENTS.md §4 "위험 4곳")
- Server/Client 경계, route.ts vs actions.ts, Next 15 미캐싱(`router.refresh()`), `NEXT_PUBLIC_` 노출.
- 이 4곳은 **무엇을 왜 그렇게 했는지 주석**을 남긴다. 사용자가 직접 검토·설명할 수 있어야 한다.

## 하지 말 것
- 스택·버전 임의 변경, 라이브러리 임의 추가.
- URL 하드코딩, 실제 백엔드 주소를 `NEXT_PUBLIC_`로 노출.
- 한 커밋에 여러 기능 섞기(커밋 컨벤션은 AGENTS.md §6).
