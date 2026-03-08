# StorytellingMap 분석 문서

## 원본 사이트 분석

### 사이트 정보
- **URL**: https://tympanus.net/Development/StorytellingMap/
- **원작자**: Lucas Bebber (Codrops, 2015)
- **참조 구현**: TheJoin95/storytelling-map (GitHub)

### 핵심 기능

#### 1. 스크롤 기반 스토리텔링
- 페이지 스크롤에 따라 텍스트 콘텐츠가 순차적으로 표시됨
- 각 섹션은 여행의 한 도시/장소를 나타냄
- `data-zoom-start`, `data-zoom-middle`, `data-stay` 속성으로 지도 줌 레벨 제어

#### 2. 지도 경로 애니메이션
- SVG 지도를 Canvas에 렌더링
- 스크롤 위치에 따라 경로가 점진적으로 그려짐
- 방문한 경로와 미방문 경로를 색상으로 구분
- 현재 위치를 실시간으로 표시

#### 3. 레이아웃 구조
```
┌─────────────────────────────┐
│          Header             │  ← 전체 화면 히어로 이미지
│    (Full-screen Hero)       │
├─────────────────────────────┤
│        Intro Quote          │  ← 인트로 인용문
│   (Full-screen blockquote)  │
├─────────────────────────────┤
│  ┌──────┐                   │
│  │ Text │    Fixed Map      │  ← 텍스트(50% 너비) + 고정 지도 배경
│  │      │    Background     │
│  └──────┘                   │
│         ┌──────┐            │
│         │ Text │            │  ← 교차 배치 (좌/우)
│         └──────┘            │
├─────────────────────────────┤
│          Footer             │
└─────────────────────────────┘
```

#### 4. 기술 스택 (원본)
- **지도**: Canvas + SVG 경로 렌더링
- **애니메이션**: GSAP (TweenLite/TweenMax)
- **빌드**: Webpack + Babel (ES2015)
- **스타일**: Vanilla CSS (normalize.css)
- **미디어**: Instagram 임베드, 500px 이미지

#### 5. 인터랙션 패턴
- 스크롤 → 섹션 감지 → 지도 뷰 업데이트
- 각 섹션에 도달하면 줌 레벨 변경
- "Fun Fact" 팝업 시스템 (클릭으로 추가 정보 표시)
- 고정 지도 컨테이너 (`position: fixed; z-index: -1`)

### 디자인 분석

#### 타이포그래피
- 제목: Baskerville 계열 세리프 폰트
- 본문: Avenir Next, Helvetica Neue, Arial
- 인용문: Baskerville 이탤릭

#### 색상 팔레트
- 배경: `#181922` (다크 네이비)
- 텍스트: `#5d5c56` (그레이)
- 액센트: `#47dbb4` (에메랄드 그린)
- 부제목: `#cecec5`, `#5f646c`

#### 레이아웃
- 텍스트 섹션: 50% 너비, 최대 700px
- 반응형: 모바일에서 100% 너비
- 충분한 여백과 패딩으로 읽기 편안함 유지

## 재개발 아키텍처

### 기술 선택

| 영역 | 원본 | 재개발 | 선택 이유 |
|------|------|--------|-----------|
| 프레임워크 | Vanilla JS | React 19 + TypeScript | 컴포넌트 기반, 타입 안전성 |
| 빌드 | Webpack | Vite 7 | 빠른 HMR, ESM 네이티브 |
| 지도 | Canvas + SVG | MapLibre GL JS | 실제 인터랙티브 지도, 무료, API 키 불필요 |
| 애니메이션 | GSAP | CSS Transitions + IntersectionObserver | 가벼움, 네이티브 지원 |
| 스타일링 | Vanilla CSS | Tailwind CSS 4 | 유틸리티 퍼스트, 빠른 개발 |
| UI | - | shadcn/ui 패턴 | cn() 유틸리티, 접근성 |
| 테스트 | - | Vitest + Testing Library | 빠른 실행, React 통합 |

### 독립 레이어 아키텍처

```
StorytellingMap
├── MapLayer (고정 배경)         ← 지도 + 경로 + 마커
│   └── MapLibre GL JS
│       ├── full-route (점선)
│       ├── visited-route (실선 + 글로우)
│       └── current-position (펄스 마커)
│
├── ContentLayer (스크롤 전경)   ← 텍스트 + 이미지
│   ├── HeroSection
│   ├── IntroSection
│   ├── StoryCard[] (교차 배치)
│   └── Epilogue
│
└── ProgressBar (고정 UI)       ← 진행률 + 현재 위치
```

#### 콘텐츠 교체 방법
`StoryData` 타입의 데이터 객체만 교체하면 됨:
```typescript
interface StoryData {
  title: string
  sections: StorySection[]
  mapStyle: string
  // ...
}
```
블로그 글, 여행기, 프로젝트 소개 등 어떤 콘텐츠든 동일한 구조로 교체 가능.
