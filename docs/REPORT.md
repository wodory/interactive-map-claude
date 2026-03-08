# StorytellingMap 클론 프로젝트 보고서

## 프로젝트 개요

Codrops의 StorytellingMap 데모를 분석하고, React + Tailwind CSS + MapLibre GL JS 기반으로 재개발한 프로젝트입니다.

## 완료 항목

### 1. 분석 (Analysis)
- [x] 원본 사이트 HTML/CSS/JS 소스 분석
- [x] 커뮤니티 포크(TheJoin95/storytelling-map) 코드 분석
- [x] 인터랙션 패턴, 디자인 시스템, 기술 스택 파악
- [x] 분석 문서 작성 (`docs/ANALYSIS.md`)

### 2. 아키텍처 설계
- [x] 독립 레이어 구조: MapLayer / ContentLayer / ProgressBar
- [x] 타입 시스템: `StoryData`, `StorySection`, `MapViewState` 등
- [x] 커스텀 훅: `useScrollProgress`, `useMapRoute`
- [x] 콘텐츠 교체 가능한 데이터 기반 구조

### 3. 구현

#### 프로젝트 구조
```
storytelling-map/
├── src/
│   ├── components/
│   │   ├── StorytellingMap.tsx      # 메인 오케스트레이터
│   │   ├── map/
│   │   │   └── MapLayer.tsx         # MapLibre GL 지도 레이어
│   │   ├── content/
│   │   │   ├── ContentLayer.tsx     # 콘텐츠 레이어 컨테이너
│   │   │   ├── HeroSection.tsx      # 전체화면 히어로
│   │   │   ├── IntroSection.tsx     # 인트로 인용문
│   │   │   └── StoryCard.tsx        # 스토리 섹션 카드
│   │   └── layout/
│   │       └── ProgressBar.tsx      # 진행률 표시
│   ├── hooks/
│   │   ├── useScrollProgress.ts     # 스크롤 진행률 추적
│   │   └── useMapRoute.ts           # 경로 계산
│   ├── data/
│   │   └── sampleStory.ts           # 샘플 스토리 데이터
│   ├── types/
│   │   └── story.ts                 # TypeScript 타입 정의
│   ├── lib/
│   │   └── utils.ts                 # cn() 유틸리티
│   └── test/
│       ├── setup.ts
│       ├── storyData.test.ts        # 데이터 무결성 테스트
│       ├── hooks.test.ts            # 훅 로직 테스트
│       └── components.test.tsx      # 컴포넌트 렌더링 테스트
├── docs/
│   ├── ANALYSIS.md                  # 분석 문서
│   └── REPORT.md                    # 이 보고서
└── package.json
```

#### 핵심 구현 내용

**MapLayer (지도 레이어)**
- MapLibre GL JS 기반 인터랙티브 지도
- CARTO Positron 스타일 (깔끔한 라이트 테마)
- API 키 불필요 (오픈소스)
- 3개 레이어: 전체 경로(점선), 방문 경로(실선+글로우), 위치 마커(펄스)
- `easeTo` 로 부드러운 카메라 전환 (zoom, pitch, bearing)

**ContentLayer (콘텐츠 레이어)**
- 완전히 독립적인 스크롤 가능 전경 레이어
- 반투명 카드 UI (backdrop-blur, 그림자)
- 좌우 교차 배치
- IntersectionObserver 기반 등장 애니메이션
- 이미지 lazy loading + hover 확대 효과

**스크롤 동기화**
- `useScrollProgress` 훅: requestAnimationFrame 기반 성능 최적화
- 뷰포트 상단 40% 지점을 기준으로 활성 섹션 판별
- 섹션 내 진행률 계산으로 부드러운 경로 애니메이션

**경로 계산**
- `useMapRoute` 훅: 섹션별 경로 세그먼트를 연결
- 중간 지점 보간(interpolation)으로 부드러운 이동
- useMemo로 불필요한 재계산 방지

### 4. 독립 레이어 아키텍처

콘텐츠와 지도가 완전히 분리되어 있어, `sampleStory.ts`의 데이터만 교체하면 됩니다:

```typescript
// 블로그 글로 교체 예시
const blogStory: StoryData = {
  title: '나의 블로그',
  sections: [
    {
      id: 'post-1',
      title: '첫 번째 글',
      location: '서울, 한국',
      content: '블로그 내용...',
      mapView: { center: { lng: 126.9780, lat: 37.5665 }, zoom: 12 },
    }
  ],
  // ...
}
```

### 5. 테스트 결과

```
Test Files  3 passed (3)
     Tests  25 passed (25)

테스트 영역:
- 데이터 무결성 (7 tests): 필수 필드, 좌표 유효성, 고유 ID
- 훅 로직 (6 tests): 경로 계산, 진행률 추적, 엣지 케이스
- 컴포넌트 렌더링 (12 tests): 제목/내용/이미지 렌더링, 활성 상태
```

### 6. 빌드 결과

```
✓ TypeScript: 0 errors
✓ Vite Build: 성공 (7.02s)
  - HTML: 0.46 kB
  - CSS: 92.42 kB (gzip: 14.78 kB)
  - JS: 1,274.13 kB (gzip: 357.63 kB)
```

## 기술 스택

| 기술 | 버전 | 용도 |
|------|------|------|
| React | 19.2 | UI 프레임워크 |
| TypeScript | 5.9 | 타입 안전성 |
| Vite | 7.3 | 빌드 도구 |
| Tailwind CSS | 4.2 | 스타일링 |
| MapLibre GL JS | 5.19 | 지도 렌더링 |
| Vitest | 4.0 | 테스트 프레임워크 |
| Testing Library | 16.3 | 컴포넌트 테스트 |

## 원본 대비 개선 사항

1. **실제 지도**: SVG 정적 지도 → MapLibre GL 인터랙티브 지도 (확대/축소/회전)
2. **3D 카메라**: pitch, bearing으로 입체적 지도 뷰
3. **경로 글로우 효과**: 방문 경로에 블러 글로우 추가
4. **반투명 카드 UI**: backdrop-blur로 지도와 콘텐츠의 시각적 연결
5. **콘텐츠 교체 용이성**: 데이터 기반 아키텍처로 재사용성 확보
6. **타입 안전성**: 전체 TypeScript 적용
7. **테스트**: 25개 테스트 케이스로 안정성 확보
8. **현대적 스택**: React 19 + Vite 7 + Tailwind 4
