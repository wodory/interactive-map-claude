# StorytellingMap 프로젝트 보고서

## 프로젝트 개요

Codrops의 StorytellingMap 데모를 분석하고, React + Tailwind CSS + MapLibre GL JS 기반으로 재개발. 피드 시스템과 tiptap 글쓰기 기능을 추가하여 콘텐츠 생산-소비 플랫폼으로 확장.

---

## Phase 1: StorytellingMap 클론

### 분석
- 원본: Canvas + SVG 지도, GSAP 애니메이션, Webpack + Babel
- 커뮤니티 포크(TheJoin95/storytelling-map) 소스 코드 전체 분석
- 스크롤 기반 섹션 감지, 줌 레벨 제어, 경로 애니메이션 패턴 파악

### 독립 레이어 아키텍처
```
StorytellingMap
├── MapLayer (fixed)     → MapLibre GL JS + 경로 + 마커
├── ContentLayer (scroll) → 히어로 + 스토리 카드
└── ProgressBar (fixed)   → 진행률 + 위치
```

콘텐츠와 지도 완전 분리 — `StoryData` 교체만으로 블로그, 여행기 등으로 재사용 가능.

---

## Phase 2: 피드 + 글쓰기 시스템

### 기능
| 기능 | 설명 |
|------|------|
| **피드 페이지** (`/`) | 저장된 글 목록, 최신순/인기순 정렬, 삭제 |
| **글쓰기 페이지** (`/write`) | tiptap 리치 텍스트 에디터, 저장 |
| **스토리 데모** (`/story`) | 기존 StorytellingMap 보기 |

### Storage Adapter 패턴
```typescript
interface StorageAdapter {
  getAll(): Promise<FeedItem[]>
  getById(id: string): Promise<FeedItem | null>
  save(item: FeedItem): Promise<void>
  delete(id: string): Promise<void>
}
```
- 현재: `LocalStorageAdapter` (localStorage)
- 확장: `ApiStorageAdapter`, `IndexedDBAdapter` 등 — 인터페이스만 구현하면 됨
- React Context로 주입 → 컴포넌트 코드 변경 없이 교체 가능

### 프로젝트 구조
```
storytelling-map/
├── src/
│   ├── components/
│   │   ├── StorytellingMap.tsx
│   │   ├── map/MapLayer.tsx
│   │   ├── content/{ContentLayer,HeroSection,IntroSection,StoryCard}.tsx
│   │   ├── feed/{FeedTopBar,FeedCard,FeedList,ViewDropdown}.tsx
│   │   ├── write/TiptapEditor.tsx
│   │   └── layout/ProgressBar.tsx
│   ├── pages/{FeedPage,WritePage,StoryPage}.tsx
│   ├── storage/{StorageAdapter,LocalStorageAdapter,StorageContext}.ts(x)
│   ├── hooks/{useScrollProgress,useMapRoute}.ts
│   ├── types/{story,feed}.ts
│   ├── data/sampleStory.ts
│   └── test/{setup,storyData,hooks,components,pages,storage}.test.ts(x)
├── docs/{ANALYSIS,REPORT}.md
└── package.json
```

---

## 에이전트 워크플로우

### PM 에이전트
- 전체 아키텍처 설계: 라우팅, 데이터 모델, 컴포넌트 계층, 파일 목록
- BE/FE 에이전트 작업 분배

### BE 에이전트 (병렬)
- `FeedItem` 타입, `StorageAdapter` 인터페이스
- `LocalStorageAdapter` 구현 (CRUD, 에러 핸들링)
- `StorageContext` (React Context + `useStorage` 훅)
- 스토리지 테스트 6개

### FE 에이전트 (병렬)
- 3개 페이지: FeedPage, WritePage, StoryPage
- 5개 컴포넌트: FeedTopBar, ViewDropdown, FeedCard, FeedList, TiptapEditor
- 페이지 테스트 7개

### Review 에이전트
발견 이슈: 6 Major, 12 Minor
- FeedCard `cursor-pointer` but no click handler
- 에러 핸들링 누락 (getAll, save)
- 접근성 (aria-label 누락, 키보드 가시성)
- 삭제 확인 없음

### Designer 에이전트
발견 이슈: 3 Critical, 8 Improvement
- 삭제 버튼 모바일 불가시
- sticky header 미적용
- Save 버튼 disabled 상태 없음
- 터치 타겟 크기 부족

### QA 에이전트
- 38/38 테스트 통과
- TypeScript 에러 0
- 빌드 성공
- 커버리지 갭 식별 (WritePage, FeedPage 통합 테스트)

---

## 리뷰 반영 (수정 완료)

| 이슈 | 수정 내용 |
|------|-----------|
| FeedCard `cursor-pointer` 제거 | `cursor-pointer` 삭제 |
| 삭제 확인 없음 | `window.confirm()` 추가 |
| 삭제 버튼 모바일 불가시 | `opacity-100 sm:opacity-0 sm:group-hover:opacity-100` |
| sticky header | FeedTopBar, WritePage 헤더에 `sticky top-0 z-10` |
| Save disabled 상태 | `saving` state + `disabled:opacity-50` |
| Ctrl+S 단축키 | `useEffect` keydown listener |
| aria-label 누락 | ViewDropdown, 삭제 버튼, 툴바 버튼에 추가 |
| focus-visible 링 | 모든 인터랙티브 요소에 추가 |
| 터치 타겟 | 삭제 버튼 `p-2 min-w-[36px]`, select `py-2 min-h-[40px]` |
| FeedPage 에러 핸들링 | `.catch()` + loading state |
| WritePage 에러 핸들링 | `try/catch` + alert |
| FeedPage h1 | `<h1 className="sr-only">` 추가 |
| 반응형 padding | `px-4 sm:px-6` |

---

## 최종 테스트 결과

```
Test Files  5 passed (5)
     Tests  38 passed (38)

- storyData.test.ts:    7 tests  (데이터 무결성)
- hooks.test.ts:        6 tests  (경로 계산, 스크롤 추적)
- components.test.tsx: 12 tests  (스토리 컴포넌트 렌더링)
- pages.test.tsx:       7 tests  (피드/글쓰기 컴포넌트)
- storage.test.ts:      6 tests  (어댑터 CRUD)
```

## 빌드 결과

```
✓ TypeScript: 0 errors
✓ Vite Build: 성공 (5.99s)
  - CSS: 98.12 kB (gzip: 15.68 kB)
  - JS: 1,695.52 kB (gzip: 494.33 kB)
```

## 기술 스택

| 기술 | 버전 | 용도 |
|------|------|------|
| React | 19.2 | UI 프레임워크 |
| TypeScript | 5.9 | 타입 안전성 |
| Vite | 7.3 | 빌드 도구 |
| Tailwind CSS | 4.2 | 스타일링 |
| MapLibre GL JS | 5.19 | 지도 렌더링 |
| tiptap | latest | 리치 텍스트 에디터 |
| react-router-dom | latest | SPA 라우팅 |
| Vitest | 4.0 | 테스트 |
| Testing Library | 16.3 | 컴포넌트 테스트 |

## 라우팅

| 경로 | 페이지 | 설명 |
|------|--------|------|
| `/` | FeedPage | 피드 목록, 정렬, 삭제 |
| `/write` | WritePage | tiptap 에디터, 저장 |
| `/story` | StoryPage | StorytellingMap 데모 |
