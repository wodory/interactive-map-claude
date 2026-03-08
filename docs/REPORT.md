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

## Phase 3: 글 뷰어 + 장소 정규화 파이프라인

### 핵심 기능
| 기능 | 설명 |
|------|------|
| **글 뷰어** (`/view/:id`) | 피드에서 글 클릭 → StorytellingMap 포맷으로 표시 |
| **장소 추출** | tiptap 콘텐츠에서 장소명 자동 추출 (마커/키워드/패턴) |
| **장소 해석** | 50+ 도시/랜드마크 내장 사전으로 좌표 변환 |
| **스토리 변환** | FeedItem + 좌표 → StoryData (섹션/경로/맵뷰 자동 생성) |

### 장소 정규화 파이프라인 아키텍처
```
FeedItem.content (tiptap JSON)
    │
    ▼
┌─────────────────────┐
│ LocationExtractor    │  텍스트에서 장소명 추출
│ (SimpleLocationExtractor)
│ - [location: ...] 마커 (confidence: 1.0)
│ - 키워드 기반 ("in Paris") (confidence: 0.8)
│ - 대문자 패턴 (confidence: 0.4)
└────────┬────────────┘
         │ ExtractedLocation[]
         ▼
┌─────────────────────┐
│ LocationResolver     │  장소명 → 좌표 변환
│ (StaticLocationResolver)
│ - 정확 일치 (이름/별칭)
│ - 퍼지 매칭 (부분 문자열)
│ - EXIF 좌표 패스스루
└────────┬────────────┘
         │ ResolvedLocation[]
         ▼
┌─────────────────────┐
│ StoryConverter       │  FeedItem + 좌표 → StoryData
│ - tiptap 섹션 파싱 (헤딩 기준 분할)
│ - 섹션-장소 매칭 (이름 포함 여부)
│ - 경로 세그먼트 생성
│ - MapView 자동 생성
└────────┬────────────┘
         │ StoryData
         ▼
    StorytellingMap 렌더링
```

### 인터페이스 설계 (확장 포인트)
```typescript
// 현재: SimpleLocationExtractor (휴리스틱)
// 확장: LLMLocationExtractor (GPT/Claude API), EXIFLocationExtractor
interface LocationExtractor {
  extract(content: string): Promise<ExtractedLocation[]>
}

// 현재: StaticLocationResolver (내장 사전)
// 확장: NominatimResolver, MapboxResolver (지오코딩 API)
interface LocationResolver {
  resolve(locations: ExtractedLocation[]): Promise<ResolvedLocation[]>
}
```

### FeedCard → ViewPage 흐름
1. `FeedCard` → `<Link to="/view/{id}">` 래핑
2. `ViewPage` → `useParams`로 ID 추출
3. `storage.getById(id)` → `FeedItem` 로드
4. `buildStoryFromFeedItemAsync(item)` → 비동기 파이프라인 실행
5. `<StorytellingMap story={storyData} />` 렌더링

### 프로젝트 구조 (Phase 3 추가분)
```
src/
├── geo/
│   ├── LocationExtractor.ts    장소 추출기 (텍스트 → 장소명)
│   ├── LocationResolver.ts     장소 해석기 (장소명 → 좌표)
│   ├── StoryConverter.ts       스토리 변환기 (FeedItem → StoryData)
│   └── index.ts                파이프라인 오케스트레이터
├── pages/
│   └── ViewPage.tsx            글 뷰어 페이지
├── types/
│   └── location.ts             장소 관련 타입 정의
└── test/
    ├── geo.test.ts             장소 파이프라인 테스트 (24개)
    └── viewPage.test.tsx       뷰어 페이지 테스트 (3개)
```

---

## Phase 3 리뷰 반영

### 에이전트 리뷰 결과
- QA: Critical 0, Major 3 (퍼지 매칭 false positive, 중복 텍스트 추출, 키워드 regex 한계)
- Review: Critical 0, Major 4 (퍼지 매칭, 중복 코드, 싱글톤 패턴, subtitle 계약)
- Designer: Critical 5, Improvement 8 (섹션 수 하드코딩, 스피너 접근성, 포커스 관리)

### 수정 사항

| 이슈 | 수정 내용 |
|------|-----------|
| 퍼지 매칭 false positive (la, sf, dc) | 3자 미만 문자열 퍼지 매칭 제외 |
| StoryCard 섹션 수 하드코딩 (10) | `totalSections` prop 추가, 실제 섹션 수 표시 |
| ViewPage 로딩 스피너 접근성 | `role="status"` + `aria-label` + sr-only 텍스트 추가 |
| ProgressBar 접근성 없음 | `role="progressbar"` + `aria-valuenow/min/max` + `aria-label` |
| ViewPage sync vs async 호출 | `buildStoryFromFeedItem` → `buildStoryFromFeedItemAsync` (await) |

---

## Phase 4: PostgreSQL Storage Adapter

### 핵심 기능
| 기능 | 설명 |
|------|------|
| **PostgresStorageAdapter** | `StorageAdapter` 인터페이스의 PostgreSQL 구현 |
| **마이그레이션 시스템** | `schema_migrations` 테이블로 버전 추적, 자동 실행 |
| **어댑터 팩토리** | `STORAGE_ADAPTER` 환경변수로 local/postgres 전환 |
| **OS별 설치 가이드** | macOS, Ubuntu, Fedora, Windows, Docker 지원 |

### 아키텍처
```
STORAGE_ADAPTER env
    │
    ▼
createAdapter()
    ├── "local"  → LocalStorageAdapter (브라우저 localStorage)
    └── "postgres" → PostgresStorageAdapter (postgres.js)
                      ├── runMigrations() → schema_migrations 추적
                      └── postgres-config → DATABASE_URL 또는 PG_* 변수
```

### 프로젝트 구조 (Phase 4 추가분)
```
src/storage/
├── PostgresStorageAdapter.ts   PostgreSQL CRUD (UPSERT, snake_case→camelCase)
├── postgres-config.ts          환경변수 → 접속 설정 변환
├── runMigrations.ts            마이그레이션 러너 (schema_migrations 추적)
└── createAdapter.ts            팩토리 (env → 어댑터 인스턴스)
src/test/
└── postgres-storage.test.ts    15 tests (어댑터, 설정, 마이그레이션)
docs/
└── POSTGRESQL_SETUP.md         OS별 설치/초기화/콜드 스타트 가이드
.env.example                    환경변수 템플릿
```

### 기술 선택
| 결정 | 이유 |
|------|------|
| **postgres.js** (vs pg) | ESM 네이티브, Tagged template SQL (인젝션 방지), 경량 |
| **BIGINT 컬럼** | `Date.now()` epoch ms 그대로 저장 |
| **UPSERT** | `ON CONFLICT (id) DO UPDATE` — LocalStorageAdapter와 동일한 동작 |
| **동적 import** | postgres 의존성을 local 모드에서 번들에 포함시키지 않음 |

---

## 최종 테스트 결과

```
Test Files  8 passed (8)
     Tests  80 passed (80)

- storyData.test.ts:          7 tests  (데이터 무결성)
- hooks.test.ts:              6 tests  (경로 계산, 스크롤 추적)
- components.test.tsx:       12 tests  (스토리 컴포넌트 렌더링)
- pages.test.tsx:             7 tests  (피드/글쓰기 컴포넌트)
- storage.test.ts:            6 tests  (LocalStorage 어댑터 CRUD)
- geo.test.ts:               24 tests  (장소 추출/해석/변환 파이프라인)
- viewPage.test.tsx:          3 tests  (뷰어 페이지 상태)
- postgres-storage.test.ts:  15 tests  (PostgreSQL 어댑터/설정/마이그레이션)
```

## 빌드 결과

```
✓ TypeScript: 0 errors
✓ Vite Build: 성공 (7.63s)
  - CSS: 99.86 kB (gzip: 15.96 kB)
  - JS: 1,707.07 kB (gzip: 498.26 kB)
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
| postgres.js | 3.4 | PostgreSQL 클라이언트 |
| Vitest | 4.0 | 테스트 |
| Testing Library | 16.3 | 컴포넌트 테스트 |

## 라우팅

| 경로 | 페이지 | 설명 |
|------|--------|------|
| `/` | FeedPage | 피드 목록, 정렬, 삭제 |
| `/write` | WritePage | tiptap 에디터, 저장 |
| `/story` | StoryPage | StorytellingMap 데모 |
| `/view/:id` | ViewPage | 글 뷰어 (StorytellingMap 포맷) |

## 문서

| 문서 | 설명 |
|------|------|
| `docs/DEVELOPER_GUIDE.md` | 개발자 가이드 (아키텍처, 타입, 컴포넌트, 확장 방법) |
| `docs/REPORT.md` | 프로젝트 보고서 (본 문서) |
| `docs/ANALYSIS.md` | 원본 Codrops 데모 분석 |
| `docs/POSTGRESQL_SETUP.md` | PostgreSQL OS별 설치/초기화/콜드 스타트 가이드 |
