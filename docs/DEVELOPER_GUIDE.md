# StorytellingMap 개발자 가이드

> 이 문서는 프로젝트의 아키텍처, 설계 결정, 모든 컴포넌트 및 API를 설명합니다.
> 신입 개발자가 이 문서만으로 프로젝트를 이해하고 이어서 개발할 수 있는 수준으로 작성되었습니다.

---

## 목차

1. [프로젝트 개요](#프로젝트-개요)
2. [설치 및 실행](#설치-및-실행)
3. [기술 스택](#기술-스택)
4. [프로젝트 구조](#프로젝트-구조)
5. [아키텍처](#아키텍처)
6. [라우팅](#라우팅)
7. [타입 시스템](#타입-시스템)
8. [컴포넌트](#컴포넌트)
9. [페이지](#페이지)
10. [스토리지 레이어](#스토리지-레이어)
11. [장소 정규화 파이프라인](#장소-정규화-파이프라인)
12. [커스텀 훅](#커스텀-훅)
13. [유틸리티](#유틸리티)
14. [테스트](#테스트)
15. [확장 가이드](#확장-가이드)
16. [설계 결정 기록](#설계-결정-기록)

---

## 프로젝트 개요

StorytellingMap은 스크롤 기반 스토리텔링 지도 뷰어입니다. 사용자가 글을 작성하면, 본문에서 장소를 자동 추출하여 MapLibre GL JS 기반의 인터랙티브 지도 위에 경로와 함께 표시합니다.

### 핵심 기능
- **스크롤 기반 지도 스토리텔링**: 스크롤에 따라 지도가 자동으로 이동/줌하며 경로를 표시
- **피드 시스템**: 글 목록 표시, 정렬, 삭제
- **tiptap 글쓰기**: 리치 텍스트 에디터로 글 작성
- **장소 정규화 파이프라인**: 텍스트에서 장소 추출 → 좌표 변환 → StoryData 생성
- **독립 레이어 아키텍처**: 지도와 콘텐츠가 완전히 분리되어 재사용 가능

---

## 설치 및 실행

### 필수 조건
- Node.js 18+
- npm 9+ 또는 yarn

### 설치
```bash
cd storytelling-map
npm install
```

### 개발 서버
```bash
npm run dev
# → http://localhost:5173
```

### 프로덕션 빌드
```bash
npm run build
npm run preview  # 빌드 결과 미리보기
```

### 테스트
```bash
npm test          # 단일 실행
npm run test:watch  # 감시 모드
```

### 린트
```bash
npm run lint
```

---

## 기술 스택

| 기술 | 버전 | 선택 이유 |
|------|------|-----------|
| **React** | 19.2 | 최신 리액트, Hooks 기반 |
| **TypeScript** | 5.9 | 타입 안전성, IDE 지원 |
| **Vite** | 7.3 | 빠른 HMR, ESM 기반 빌드 |
| **Tailwind CSS** | 4.2 | 유틸리티 퍼스트 CSS, 빠른 프로토타이핑 |
| **MapLibre GL JS** | 5.19 | 무료, API 키 불필요 (Mapbox GL의 오픈소스 포크) |
| **tiptap** | 3.20 | ProseMirror 기반 모듈식 에디터 |
| **react-router-dom** | 7.13 | 표준 SPA 라우팅 |
| **Vitest** | 4.0 | Vite 네이티브 테스트 러너 |
| **Testing Library** | 16.3 | 사용자 관점의 컴포넌트 테스트 |
| **lucide-react** | 0.577 | 경량 아이콘 라이브러리 |

### 왜 MapLibre GL JS인가?
- Mapbox GL JS와 API 호환이지만 완전 오픈소스
- API 키 없이 바로 사용 가능 (CartoDB 무료 타일 사용)
- 벡터 타일 + WebGL 기반으로 고성능
- `easeTo` API로 부드러운 카메라 전환

### 왜 tiptap인가?
- ProseMirror 기반으로 확장성 뛰어남
- `getJSON()` → 구조화된 JSON으로 저장 (장소 추출에 유리)
- 플러그인 아키텍처로 향후 이미지/영상 삽입 확장 가능

---

## 프로젝트 구조

```
storytelling-map/
├── docs/
│   ├── ANALYSIS.md              원본 사이트 분석 문서
│   ├── REPORT.md                프로젝트 보고서
│   └── DEVELOPER_GUIDE.md       이 문서
├── src/
│   ├── components/
│   │   ├── StorytellingMap.tsx   메인 오케스트레이터
│   │   ├── map/
│   │   │   └── MapLayer.tsx     MapLibre GL 지도 레이어
│   │   ├── content/
│   │   │   ├── ContentLayer.tsx  스크롤 콘텐츠 레이어
│   │   │   ├── HeroSection.tsx   전체화면 히어로 섹션
│   │   │   ├── IntroSection.tsx  인용구 섹션
│   │   │   └── StoryCard.tsx     개별 스토리 카드
│   │   ├── feed/
│   │   │   ├── FeedCard.tsx      피드 카드 (링크 + 삭제)
│   │   │   ├── FeedList.tsx      반응형 카드 그리드
│   │   │   ├── FeedTopBar.tsx    상단 바 (글쓰기 + 정렬)
│   │   │   └── ViewDropdown.tsx  정렬 드롭다운
│   │   ├── write/
│   │   │   └── TiptapEditor.tsx  tiptap 에디터 + 툴바
│   │   └── layout/
│   │       └── ProgressBar.tsx   진행률 표시
│   ├── pages/
│   │   ├── FeedPage.tsx          피드 목록 페이지
│   │   ├── WritePage.tsx         글쓰기 페이지
│   │   ├── StoryPage.tsx         샘플 스토리 데모
│   │   └── ViewPage.tsx          글 뷰어 (피드 → 스토리맵)
│   ├── geo/
│   │   ├── LocationExtractor.ts  텍스트 → 장소명 추출
│   │   ├── LocationResolver.ts   장소명 → 좌표 변환
│   │   ├── StoryConverter.ts     FeedItem → StoryData 변환
│   │   └── index.ts              파이프라인 오케스트레이터
│   ├── storage/
│   │   ├── StorageAdapter.ts     스토리지 인터페이스
│   │   ├── LocalStorageAdapter.ts localStorage 구현
│   │   └── StorageContext.tsx     React Context + useStorage 훅
│   ├── hooks/
│   │   ├── useScrollProgress.ts  스크롤 진행률 추적
│   │   └── useMapRoute.ts        경로 계산 (전체/방문/현재)
│   ├── types/
│   │   ├── story.ts              스토리 관련 타입
│   │   ├── feed.ts               피드 관련 타입
│   │   └── location.ts           장소 관련 타입
│   ├── data/
│   │   └── sampleStory.ts        샘플 스토리 데이터
│   ├── lib/
│   │   └── utils.ts              cn() 유틸리티
│   ├── test/
│   │   ├── setup.ts              테스트 설정
│   │   ├── storyData.test.ts     데이터 무결성 테스트
│   │   ├── hooks.test.ts         훅 테스트
│   │   ├── components.test.tsx   컴포넌트 테스트
│   │   ├── pages.test.tsx        페이지 테스트
│   │   ├── storage.test.ts       스토리지 테스트
│   │   ├── geo.test.ts           장소 파이프라인 테스트
│   │   └── viewPage.test.tsx     뷰어 페이지 테스트
│   ├── App.tsx                   라우터 + 프로바이더
│   └── main.tsx                  엔트리 포인트
├── package.json
├── vite.config.ts
├── tsconfig.json
└── tsconfig.app.json
```

---

## 아키텍처

### 전체 데이터 흐름

```
사용자 글 작성 (WritePage + tiptap)
       │
       ▼
FeedItem 저장 (StorageAdapter → localStorage)
       │
       ▼
피드 목록 표시 (FeedPage → FeedCard[])
       │ 카드 클릭
       ▼
ViewPage → buildStoryFromFeedItemAsync(item)
       │
       ├─→ LocationExtractor.extract(content)  → ExtractedLocation[]
       ├─→ LocationResolver.resolve(locations)  → ResolvedLocation[]
       └─→ convertFeedItemToStory(item, locs)   → StoryData
              │
              ▼
       StorytellingMap (렌더링)
       ├── MapLayer      ← targetView, routes
       ├── ContentLayer   ← sections, activeIndex
       └── ProgressBar    ← globalProgress
```

### 독립 레이어 아키텍처

StorytellingMap의 핵심 설계. 지도와 콘텐츠가 완전히 분리되어 있습니다:

```
┌─────────────────────────────────────────┐
│ StorytellingMap (오케스트레이터)            │
│                                         │
│  ┌──────────────────────────────────┐   │
│  │ MapLayer (position: fixed)       │   │ ← z-index: 0
│  │ - MapLibre GL JS 렌더링            │   │
│  │ - 경로 (dashed/solid/glow)        │   │
│  │ - 위치 마커 (pulse 애니메이션)       │   │
│  └──────────────────────────────────┘   │
│                                         │
│  ┌──────────────────────────────────┐   │
│  │ ContentLayer (position: relative)│   │ ← z-index: 10
│  │ - HeroSection                    │   │
│  │ - IntroSection                   │   │
│  │ - StoryCard[] (스크롤)            │   │
│  │ - Epilogue                       │   │
│  └──────────────────────────────────┘   │
│                                         │
│  ┌──────────────────────────────────┐   │
│  │ ProgressBar (position: fixed)    │   │ ← z-index: 50
│  │ - 진행률 바 + 현재 위치명           │   │
│  └──────────────────────────────────┘   │
└─────────────────────────────────────────┘
```

**핵심 원칙**: `StoryData` 인터페이스만 맞추면 어떤 콘텐츠든 지도 위에 표시할 수 있습니다.

### 스크롤 → 지도 동기화 메커니즘

1. `useScrollProgress` 훅이 `scroll` 이벤트를 `requestAnimationFrame`으로 디바운스
2. `data-story-section` 속성이 있는 DOM 요소의 위치를 기반으로 `activeIndex` 계산
3. 뷰포트 40% 지점(`viewportCenter`)을 기준으로 어떤 섹션이 활성인지 판단
4. `activeIndex` 변경 → `targetView` 업데이트 → `MapLayer.easeTo()` 호출
5. `useMapRoute`가 `visitedRoute`를 계산하여 경로 애니메이션 진행

---

## 라우팅

`src/App.tsx`에서 react-router-dom v7의 `<Routes>` 기반으로 구성:

| 경로 | 컴포넌트 | 설명 |
|------|----------|------|
| `/` | `FeedPage` | 글 목록, 정렬, 삭제 |
| `/write` | `WritePage` | tiptap 에디터, 저장 |
| `/story` | `StoryPage` | 샘플 스토리 데모 (sampleStory.ts) |
| `/view/:id` | `ViewPage` | 저장된 글을 StorytellingMap으로 표시 |

`StorageContext.Provider`가 모든 라우트를 감싸서 어디서든 `useStorage()`로 스토리지 접근 가능.

---

## 타입 시스템

### `types/story.ts` — 스토리 데이터 모델

```typescript
// 지리 좌표 (MapLibre GL 형식: lng/lat)
interface GeoPoint { lng: number; lat: number }

// 지도 카메라 상태
interface MapViewState {
  center: GeoPoint
  zoom: number
  bearing?: number  // 회전 (도)
  pitch?: number    // 기울기 (도)
}

// 스토리의 개별 섹션 (하나의 카드 = 하나의 지도 위치)
interface StorySection {
  id: string
  title: string
  subtitle?: string
  location: string          // 표시될 위치명 (e.g. "Paris, France")
  content: string           // 본문 텍스트
  images?: StoryImage[]     // 첨부 이미지
  mapView: MapViewState     // 이 섹션의 지도 카메라 상태
  pathSegment?: GeoPoint[]  // 이전 섹션에서 이 섹션으로의 경로
}

// StorytellingMap이 받는 최종 데이터
interface StoryData {
  title: string
  subtitle: string
  tagline: string
  heroImage: string         // URL 또는 CSS gradient
  introQuote: string
  sections: StorySection[]
  mapStyle: string          // MapLibre GL style URL
  trailColor: string        // 전체 경로 색 (dashed)
  trailVisitedColor: string // 방문 경로 색 (solid)
}
```

### `types/feed.ts` — 피드 아이템

```typescript
interface FeedItem {
  id: string        // crypto.randomUUID()
  title: string     // 에디터에서 추출한 제목
  excerpt: string   // 본문 첫 150자
  content: string   // tiptap JSON 문자열
  createdAt: number // Date.now()
  updatedAt: number
}

type SortMode = 'newest' | 'popular'
```

### `types/location.ts` — 장소 파이프라인 타입

```typescript
// 추출된 장소 (좌표 미확정)
interface ExtractedLocation {
  name: string
  source: 'text' | 'exif' | 'manual'
  confidence: number  // 0.0 ~ 1.0
  coordinates?: GeoPoint  // EXIF인 경우 이미 좌표 있음
  context?: string   // 주변 텍스트 (디버깅용)
}

// 좌표가 확정된 장소
interface ResolvedLocation {
  name: string
  coordinates: GeoPoint
  source: 'text' | 'exif' | 'manual'
}

// 확장 포인트: 새로운 추출기/해석기 구현 시 이 인터페이스를 따름
interface LocationExtractor {
  extract(content: string): Promise<ExtractedLocation[]>
}
interface LocationResolver {
  resolve(locations: ExtractedLocation[]): Promise<ResolvedLocation[]>
}
```

---

## 컴포넌트

### `StorytellingMap` (오케스트레이터)

**파일**: `src/components/StorytellingMap.tsx`
**역할**: 세 레이어를 조합하고 훅으로 스크롤 상태를 관리

```typescript
interface StorytellingMapProps {
  story: StoryData  // 전체 스토리 데이터
}
```

**동작**:
1. `useScrollProgress(sectionCount)` → `{ activeIndex, sectionProgress, globalProgress }`
2. `useMapRoute(sections, activeIndex, sectionProgress)` → `{ fullRoute, visitedRoute, currentPosition }`
3. `sections[activeIndex].mapView` → `targetView`로 MapLayer에 전달
4. 세 레이어에 적절한 props 전달

### `MapLayer`

**파일**: `src/components/map/MapLayer.tsx`
**역할**: MapLibre GL JS 인스턴스 관리, 경로/마커 렌더링

```typescript
interface MapLayerProps {
  style: string               // 타일 스타일 URL
  targetView: MapViewState    // 카메라 대상
  fullRoute: GeoPoint[]       // 전체 경로 (dashed)
  visitedRoute: GeoPoint[]    // 방문 경로 (solid + glow)
  currentPosition: GeoPoint   // 현재 위치 마커
  trailColor: string
  trailVisitedColor: string
}
```

**GeoJSON 레이어 구성**:
- `full-route-line`: 전체 경로 (dashed, 50% opacity)
- `visited-route-line`: 방문 경로 (solid, 90% opacity)
- `visited-route-glow`: 방문 경로 글로우 (blur: 8px, 15% opacity)
- `location-dots`: 주요 지점 원형 마커

**카메라 전환**: `map.easeTo()` — duration 1200ms, easeOutQuad

**최적화**: `React.memo()` 래핑, `requestAnimationFrame`으로 업데이트 디바운스

### `ContentLayer`

**파일**: `src/components/content/ContentLayer.tsx`
**역할**: HeroSection + IntroSection + StoryCard[] + Epilogue 렌더링

```typescript
interface ContentLayerProps {
  story: StoryData
  activeIndex: number
}
```

`role="main"`으로 접근성 지원. `z-10`으로 지도 위에 표시.

### `StoryCard`

**파일**: `src/components/content/StoryCard.tsx`
**역할**: 개별 스토리 섹션 카드. IntersectionObserver로 스크롤 진입 감지.

```typescript
interface StoryCardProps {
  section: StorySection
  index: number
  isActive: boolean
}
```

**동작**:
- `IntersectionObserver` (threshold: 0.15, rootMargin: -10%) → `isVisible`
- 홀수/짝수 인덱스에 따라 좌/우 교차 배치 (`mr-auto` / `ml-auto`)
- 활성 카드에 `ring-2 ring-emerald-500/30` 강조
- `data-story-section` 속성으로 스크롤 훅과 연동

### `HeroSection`

**파일**: `src/components/content/HeroSection.tsx`
**역할**: 전체화면 히어로 (제목 + 서브타이틀 + 태그라인 + 배경 이미지)

### `IntroSection`

**파일**: `src/components/content/IntroSection.tsx`
**역할**: 인용구 섹션 (투명 배경, serif 이탤릭)

### `ProgressBar`

**파일**: `src/components/layout/ProgressBar.tsx`
**역할**: 화면 하단 고정 진행률 바 + 현재 위치명

### `FeedCard`

**파일**: `src/components/feed/FeedCard.tsx`
**역할**: 피드 아이템 카드. `<Link to="/view/{id}">`로 래핑.

```typescript
interface FeedCardProps {
  item: FeedItem
  onDelete?: (id: string) => void
}
```

**특이사항**:
- 삭제 버튼: `e.preventDefault()` + `e.stopPropagation()`으로 링크 이벤트 차단
- `window.confirm()` 확인 다이얼로그
- 모바일: 삭제 버튼 항상 표시 / 데스크톱: hover 시만 표시
- 상대 시간 표시 (Just now → Xm → Xh → Xd → 날짜)

### `FeedList`

**파일**: `src/components/feed/FeedList.tsx`
**역할**: 반응형 그리드 (1열/2열/3열)

### `FeedTopBar`

**파일**: `src/components/feed/FeedTopBar.tsx`
**역할**: 상단 고정 바 (글쓰기 버튼 + 정렬 드롭다운)

### `ViewDropdown`

**파일**: `src/components/feed/ViewDropdown.tsx`
**역할**: newest/popular 정렬 선택 드롭다운

### `TiptapEditor`

**파일**: `src/components/write/TiptapEditor.tsx`
**역할**: tiptap 에디터 + 포맷팅 툴바 (Bold, Italic, H1, H2)

```typescript
interface TiptapEditorProps {
  editor: Editor | null
}
```

---

## 페이지

### `FeedPage` (`/`)

- `useStorage().getAll()` → 글 목록 로드
- `useMemo`로 정렬 (현재 newest만, popular은 확장 가능)
- 빈 상태 → "Write your first story" CTA
- 로딩 상태 → 스피너

### `WritePage` (`/write`)

- `useEditor` (tiptap StarterKit)
- 제목 추출: 첫 heading 노드의 텍스트
- 요약 추출: 전체 평문의 첫 150자
- 저장: `crypto.randomUUID()` → `FeedItem` → `storage.save()` → navigate('/')
- `Ctrl+S` / `Cmd+S` 키보드 단축키
- 저장 중 비활성화 (`saving` state)

### `StoryPage` (`/story`)

- `sampleStory` 데이터로 `<StorytellingMap>` 렌더링
- 유럽 기차여행 데모 (10개 섹션)

### `ViewPage` (`/view/:id`)

- URL 파라미터에서 ID 추출
- `storage.getById(id)` → FeedItem 로드
- `buildStoryFromFeedItemAsync(item)` → 비동기 장소 파이프라인 실행
- 성공: `<StorytellingMap story={storyData} />`
- 에러/미발견: "Story not found" + 피드 복귀 링크
- 플로팅 뒤로가기 버튼 (투명 배경 + blur)

---

## 스토리지 레이어

### 어댑터 패턴

```
StorageAdapter (인터페이스)
     │
     ├── LocalStorageAdapter  (현재 구현)
     ├── IndexedDBAdapter     (향후)
     └── ApiStorageAdapter    (향후)
```

### `StorageAdapter` 인터페이스

```typescript
interface StorageAdapter {
  getAll(): Promise<FeedItem[]>
  getById(id: string): Promise<FeedItem | null>
  save(item: FeedItem): Promise<void>
  delete(id: string): Promise<void>
}
```

모든 메서드가 `Promise`를 반환하므로, 동기 localStorage든 비동기 API든 동일한 인터페이스로 동작합니다.

### `LocalStorageAdapter`

- 키: `storytelling-feed-items`
- 데이터 형식: `FeedItem[]`의 JSON 문자열
- `save`: 동일 ID 존재 시 업데이트, 없으면 추가
- 에러 처리: JSON 파싱 실패 시 빈 배열 반환

### `StorageContext`

```typescript
const StorageContext = createContext<StorageAdapter>(defaultAdapter)
const useStorage = () => useContext(StorageContext)
```

`App.tsx`의 `<StorageContext.Provider value={adapter}>`로 주입. 테스트 시 mock 어댑터로 교체 가능.

### 새 어댑터 추가 방법

```typescript
// 예: REST API 어댑터
class ApiStorageAdapter implements StorageAdapter {
  constructor(private baseUrl: string) {}

  async getAll() {
    const res = await fetch(`${this.baseUrl}/stories`)
    return res.json()
  }

  async getById(id: string) {
    const res = await fetch(`${this.baseUrl}/stories/${id}`)
    if (res.status === 404) return null
    return res.json()
  }

  async save(item: FeedItem) {
    await fetch(`${this.baseUrl}/stories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    })
  }

  async delete(id: string) {
    await fetch(`${this.baseUrl}/stories/${id}`, { method: 'DELETE' })
  }
}

// App.tsx에서 교체:
const adapter = new ApiStorageAdapter('https://api.example.com')
```

---

## 장소 정규화 파이프라인

### 아키텍처

```
FeedItem.content (tiptap JSON)
    │
    ▼
LocationExtractor.extract()
    │ ExtractedLocation[]
    ▼
LocationResolver.resolve()
    │ ResolvedLocation[]
    ▼
convertFeedItemToStory()
    │ StoryData
    ▼
StorytellingMap 렌더링
```

### `SimpleLocationExtractor`

**파일**: `src/geo/LocationExtractor.ts`

3단계 추출 전략:

| 우선순위 | 패턴 | 예시 | Confidence |
|---------|------|------|------------|
| 1 | `[location: ...]` 마커 | `[location: Paris]` | 1.0 |
| 2 | 키워드 + 대문자 이름 | `arrived in Barcelona` | 0.8 |
| 3 | 대문자 복합어 | `Eiffel Tower` (문장 시작) | 0.4 |

**키워드 목록**: in, at, near, from, to, visited, arrived in, arrived at, traveling to, travelling to, headed to, exploring

**중복 제거**: `Set<string>`으로 동일 장소 1회만 반환

**tiptap JSON 처리**: `extractTextFromTiptap()` 유틸리티로 JSON → 평문 변환. 비JSON 입력은 평문으로 처리.

### `StaticLocationResolver`

**파일**: `src/geo/LocationResolver.ts`

50+ 도시/랜드마크의 내장 사전. 4단계 매칭:

1. **정확 일치** (canonical name, case-insensitive)
2. **별칭 일치** (aliases, case-insensitive)
3. **퍼지 매칭** (query ⊇ name 또는 name ⊇ query)
4. **퍼지 별칭** (query ⊇ alias 또는 alias ⊇ query)

**EXIF 좌표 패스스루**: `ExtractedLocation.coordinates`가 이미 있으면 사전 조회 없이 그대로 사용.

**미매칭 장소**: 필터링 (결과에 포함하지 않음)

### `StoryConverter`

**파일**: `src/geo/StoryConverter.ts`

`convertFeedItemToStory(item, locations)` → `StoryData`

**tiptap 섹션 파싱**:
- heading 노드를 기준으로 섹션 분할
- 첫 heading 이전 콘텐츠 → "Introduction" 섹션
- 각 섹션에서 이미지 노드 추출

**장소-섹션 매칭**:
- 섹션 제목+본문에 장소명이 포함되면 매칭
- 매칭 실패 시 인덱스 기반 폴백 (locations[sectionIndex])
- 모든 장소 없으면 DEFAULT_CENTER (파리)

**경로 세그먼트**: 연속 장소 간 직선 경로 자동 생성

**Hero 이미지**: 첫 번째 이미지 사용, 없으면 CSS gradient

### `buildStoryFromFeedItemAsync` (파이프라인 오케스트레이터)

**파일**: `src/geo/index.ts`

```typescript
async function buildStoryFromFeedItemAsync(item: FeedItem): Promise<StoryData>
```

1. `extractor.extract(item.content)` → `ExtractedLocation[]`
2. `resolver.resolve(extracted)` → `ResolvedLocation[]`
3. 결과가 없으면 → `buildFallbackStory(item)` (세계 지도 중앙, 단일 섹션)
4. 결과가 있으면 → `convertFeedItemToStory(item, resolved)` (다중 섹션 + 경로)

**동기 버전** `buildStoryFromFeedItem(item)`: 항상 폴백 스토리 반환 (비동기 파이프라인 미실행)

### 새 추출기/해석기 추가 방법

```typescript
// 예: LLM 기반 장소 추출기
class LLMLocationExtractor implements LocationExtractor {
  async extract(content: string): Promise<ExtractedLocation[]> {
    const response = await fetch('/api/extract-locations', {
      method: 'POST',
      body: JSON.stringify({ content }),
    })
    return response.json()
  }
}

// geo/index.ts에서 교체:
const extractor = new LLMLocationExtractor()
```

```typescript
// 예: Nominatim 지오코딩 해석기
class NominatimResolver implements LocationResolver {
  async resolve(locations: ExtractedLocation[]): Promise<ResolvedLocation[]> {
    const results: ResolvedLocation[] = []
    for (const loc of locations) {
      if (loc.coordinates) {
        results.push({ name: loc.name, coordinates: loc.coordinates, source: loc.source })
        continue
      }
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(loc.name)}&format=json&limit=1`
      )
      const data = await res.json()
      if (data[0]) {
        results.push({
          name: loc.name,
          coordinates: { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) },
          source: loc.source,
        })
      }
    }
    return results
  }
}
```

---

## 커스텀 훅

### `useScrollProgress`

**파일**: `src/hooks/useScrollProgress.ts`

```typescript
function useScrollProgress(sectionCount: number): {
  activeIndex: number      // 현재 활성 섹션 인덱스
  sectionProgress: number  // 섹션 내 진행률 (0~1)
  globalProgress: number   // 전체 문서 스크롤 진행률 (0~1)
}
```

**동작 원리**:
- `scroll` + `resize` 이벤트 → `requestAnimationFrame`으로 디바운스
- `data-story-section` 속성이 있는 모든 DOM 요소 검색
- 뷰포트 40% 지점 기준으로 활성 섹션 판단
- `passive: true` 이벤트 리스너로 스크롤 성능 최적화

### `useMapRoute`

**파일**: `src/hooks/useMapRoute.ts`

```typescript
function useMapRoute(
  sections: StorySection[],
  activeIndex: number,
  sectionProgress: number
): {
  fullRoute: GeoPoint[]      // 전체 경로 (모든 세그먼트 연결)
  visitedRoute: GeoPoint[]   // 방문한 경로 (현재 위치까지)
  currentPosition: GeoPoint  // 현재 마커 위치
}
```

**동작 원리**:
- 모든 섹션의 `pathSegment`를 연결하여 `fullRoute` 생성 (중복 제거)
- `activeIndex`와 `sectionProgress`로 방문 경로 길이 계산
- 두 점 사이의 선형 보간으로 부드러운 마커 이동
- `useMemo`로 불필요한 재계산 방지

---

## 유틸리티

### `cn()` — 클래스명 합성

**파일**: `src/lib/utils.ts`

```typescript
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]): string
```

`clsx`로 조건부 클래스 합성 → `tailwind-merge`로 충돌 해결.

```typescript
// 예시
cn('px-4 py-2', isActive && 'bg-blue-500', 'px-6')
// → 'py-2 px-6 bg-blue-500' (px-4가 px-6로 오버라이드)
```

---

## 테스트

### 테스트 환경 설정

**파일**: `vite.config.ts`

```typescript
test: {
  globals: true,         // describe, it, expect 전역
  environment: 'jsdom',  // DOM API 모킹
  setupFiles: './src/test/setup.ts',
  css: true,
}
```

### 테스트 파일 구조 (총 65개 테스트)

| 파일 | 테스트 수 | 대상 |
|------|-----------|------|
| `storyData.test.ts` | 7 | sampleStory 데이터 무결성 |
| `hooks.test.ts` | 6 | useMapRoute 경로 계산, 보간 |
| `components.test.tsx` | 12 | StoryCard, ContentLayer 등 렌더링 |
| `pages.test.tsx` | 7 | FeedPage, WritePage 통합 |
| `storage.test.ts` | 6 | LocalStorageAdapter CRUD |
| `geo.test.ts` | 24 | 장소 추출/해석/변환/파이프라인 |
| `viewPage.test.tsx` | 3 | ViewPage 상태, FeedCard 링크 |

### 테스트 패턴

**컴포넌트 테스트**:
```typescript
// MapLibre GL 모킹 (jsdom에서 WebGL 없음)
vi.mock('maplibre-gl', () => ({ ... }))

// IntersectionObserver 모킹
class MockIntersectionObserver { ... }
window.IntersectionObserver = MockIntersectionObserver
```

**스토리지 테스트**:
```typescript
// localStorage in-memory 모킹
Object.defineProperty(globalThis, 'localStorage', { value: mockStorage })
```

**비동기 파이프라인 테스트**:
```typescript
// 실제 파이프라인을 end-to-end로 테스트
const story = await buildStoryFromFeedItemAsync(item)
expect(story.sections.length).toBeGreaterThanOrEqual(2)
```

### 테스트 실행
```bash
npm test              # 전체 실행
npx vitest run geo    # 특정 파일 실행
npx vitest --watch    # 감시 모드
```

---

## 확장 가이드

### 1. 새 스토리지 백엔드 추가

1. `StorageAdapter` 인터페이스를 구현하는 새 클래스 생성
2. `App.tsx`에서 어댑터 인스턴스 교체
3. 테스트 작성 (storage.test.ts 패턴 참조)

### 2. LLM 기반 장소 추출

1. `LocationExtractor` 인터페이스 구현
2. `geo/index.ts`의 `extractor` 인스턴스 교체
3. 필요시 환경변수로 API 키 관리

### 3. 지오코딩 API 연동

1. `LocationResolver` 인터페이스 구현
2. 레이트 리밋 관리 + 캐싱 추가 권장
3. `geo/index.ts`의 `resolver` 인스턴스 교체

### 4. EXIF 좌표 추출

1. `exifr` 등의 라이브러리로 이미지 메타데이터 파싱
2. `source: 'exif'` + `coordinates` 포함한 `ExtractedLocation` 생성
3. `StaticLocationResolver`가 자동으로 패스스루 처리

### 5. 새 에디터 기능 추가

1. tiptap extension 추가 (`@tiptap/extension-*`)
2. `TiptapEditor.tsx`에 툴바 버튼 추가
3. `WritePage.tsx`의 `useEditor` extensions에 등록

### 6. 이미지 업로드

1. tiptap Image extension 설치 (`@tiptap/extension-image`)
2. 업로드 핸들러 구현 (S3, Cloudinary 등)
3. `StoryConverter`가 자동으로 이미지 추출 (이미 지원)

### 7. popular 정렬 구현

1. `FeedItem`에 `viewCount` 등의 필드 추가
2. `FeedPage`의 `sortedItems` useMemo에서 sortMode에 따른 분기 추가
3. ViewPage에서 조회수 증가 로직 추가

---

## 설계 결정 기록

### ADR-001: MapLibre GL JS 선택
- **결정**: Mapbox GL JS 대신 MapLibre GL JS 사용
- **이유**: 완전 무료, API 키 불필요, API 호환
- **타일**: CartoDB Positron (무료, 깔끔한 디자인)
- **대안**: Leaflet (2D만 지원), Google Maps (유료)

### ADR-002: 독립 레이어 아키텍처
- **결정**: 지도(MapLayer)와 콘텐츠(ContentLayer)를 완전 분리
- **이유**: `StoryData`만 교체하면 어떤 콘텐츠든 재사용 가능
- **결과**: 블로그, 여행기, 뉴스 기사 등에 그대로 적용 가능

### ADR-003: Storage Adapter 패턴
- **결정**: 인터페이스 기반 스토리지 추상화
- **이유**: MVP에서는 localStorage, 프로덕션에서는 API/DB로 무중단 전환
- **결과**: 컴포넌트 코드 변경 없이 백엔드 교체 가능

### ADR-004: 장소 정규화 3단계 파이프라인
- **결정**: Extract → Resolve → Convert 분리
- **이유**: 각 단계를 독립적으로 교체/확장 가능
- **예시**: 추출기를 LLM으로 교체해도 해석기와 변환기는 그대로

### ADR-005: tiptap JSON 저장
- **결정**: HTML 대신 tiptap의 JSON 형식으로 저장
- **이유**: 구조화된 데이터로 장소 추출/섹션 파싱이 용이
- **대안**: Markdown (파싱 복잡), HTML (구조 파악 어려움)

### ADR-006: 스크롤 기반 감지 (IntersectionObserver)
- **결정**: GSAP 대신 IntersectionObserver + rAF 사용
- **이유**: 의존성 최소화, 네이티브 API, 60fps 보장
- **대안**: GSAP ScrollTrigger (번들 크기 증가)

### ADR-007: 비동기 장소 파이프라인
- **결정**: 모든 파이프라인 인터페이스를 `Promise` 기반으로 설계
- **이유**: 현재는 동기적이지만, API 호출(LLM, 지오코딩)로 전환 시 인터페이스 변경 없음
- **결과**: `buildStoryFromFeedItemAsync`는 async, `buildStoryFromFeedItem`은 동기 폴백

---

## 문제 해결 (Troubleshooting)

### 지도가 표시되지 않음
- CartoDB 타일 서버 상태 확인
- 브라우저 WebGL 지원 확인 (MapLibre GL은 WebGL 필수)
- 네트워크 차단 여부 확인

### 장소가 추출되지 않음
- `[location: 장소명]` 마커를 명시적으로 사용
- 대문자로 시작하는 장소명 사용 (영문)
- 내장 사전에 없는 장소는 `StaticLocationResolver`에 추가

### tiptap 에디터 관련
- `@tiptap/starter-kit`에 포함된 extension만 사용 가능
- 이미지/테이블 등은 별도 extension 설치 필요

### 테스트 실패
- `maplibre-gl` 관련: jsdom 환경에서는 반드시 모킹 필요
- `IntersectionObserver`: `setup.ts`에서 전역 모킹 확인
- localStorage: 각 테스트에서 독립 모킹 필수
