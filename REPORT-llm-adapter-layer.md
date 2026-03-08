# LLM 기반 지명 추출 어댑터 레이어 설계 보고서

## 1. 요약 (Executive Summary)

지명 추출 파이프라인을 LLM API 기반으로 확장하기 위한 인터페이스/어댑터 레이어를 설계 및 구현했습니다. 기존 휴리스틱 추출기(SimpleLocationExtractor)와 새로운 LLM 추출기(LLMLocationExtractor)를 CompositeLocationExtractor로 조합하여, 기존 기능을 유지하면서 내일 LLM API 연동 시 최소한의 코드 변경으로 전환할 수 있는 구조를 완성했습니다.

## 2. 버그 수정

### 2.1 한국어 정규식 탐욕적 매칭 버그 (Critical)

**문제**: `([가-힣]{2,}(?:\s[가-힣]{2,})*)${particle}` 패턴이 조사 앞의 모든 한글 문자열을 캡처하여 동사/부사까지 지명으로 잘못 추출.

예: "서울에서 출발하여 부산까지" → "서울에서 출발하여 부산"을 하나의 그룹으로 캡처

**해결**:
- `[가-힣]{2,}` → `[가-힣]{2,6}` (한국어 지명은 2~6음절)
- `(?:\s[가-힣]{2,})*` 다단어 그룹 제거 (한국어 지명에 공백 없음)
- 키워드 패턴도 동일하게 수정

**결과**: 2개 실패 테스트 → 전체 106개 테스트 통과

```typescript
// Before (buggy)
`([가-힣]{2,}(?:\\s[가-힣]{2,})*)${particle}`

// After (fixed)
`([가-힣]{2,6})${particle}`
```

## 3. 아키텍처 설계

### 3.1 전체 파이프라인

```
Content (tiptap JSON/plain text)
    │
    ▼
┌─────────────────────────────┐
│  CompositeLocationExtractor │
│  ┌────────────────────────┐ │
│  │ SimpleLocationExtractor│ │  ← 빠른 휴리스틱 (현재)
│  │ (heuristic, regex)     │ │
│  └────────────────────────┘ │
│  ┌────────────────────────┐ │
│  │ LLMLocationExtractor   │ │  ← LLM API (내일 연결)
│  │ (Claude API adapter)   │ │
│  └────────────────────────┘ │
└─────────────┬───────────────┘
              │ ExtractedLocation[]
              │ (name, source, confidence, lang, canonicalName)
              ▼
┌─────────────────────────────┐
│  StaticLocationResolver     │  ← canonicalName으로 좌표 검색
│  (or future Geocoding API)  │
└─────────────┬───────────────┘
              │ ResolvedLocation[]
              │ (name, coordinates, displayName, lang)
              ▼
┌─────────────────────────────┐
│  StoryConverter             │  ← StoryData + MapViewState 생성
│  (sections, mapView, paths) │
└─────────────┬───────────────┘
              │ StoryData
              ▼
┌─────────────────────────────┐
│  MapLayer (MapLibre GL JS)  │  ← 지도 렌더링 + 다국어 라벨
└─────────────────────────────┘
```

### 3.2 새로운/수정된 타입

#### `LocationSource` (location.ts)
```typescript
export type LocationSource = 'text' | 'exif' | 'manual' | 'llm'
```

#### `ExtractedLocation` 확장 필드
```typescript
lang?: string          // ISO 639-1 언어 코드 ('ko', 'en', 'ja')
canonicalName?: string // LLM이 제공하는 영문 표준명 (지오코딩용)
```

#### `ResolvedLocation` 확장 필드
```typescript
displayName?: string   // 지도 라벨에 표시할 이름
lang?: string          // 표시 이름의 언어 코드
```

#### `LLMExtractionResult` (llm.ts)
```typescript
interface LLMExtractionResult {
  name: string           // 텍스트에서 추출된 원문 지명
  canonicalName: string  // 영문 표준명 (지오코딩 해상도용)
  lang: string           // ISO 639-1 언어 코드
  confidence: number     // 0-1 신뢰도
  placeType: 'city' | 'landmark' | 'neighborhood' | 'region' | 'country' | 'other'
  context?: string       // 주변 텍스트
  coordinates?: { lat: number; lng: number }  // LLM이 좌표도 제공 가능
}
```

### 3.3 핵심 클래스

| 클래스 | 역할 | 상태 |
|--------|------|------|
| `SimpleLocationExtractor` | 정규식/휴리스틱 기반 추출 | ✅ 완료 (한국어 버그 수정) |
| `LLMLocationExtractor` | Claude API 호출로 다국어 지명 추출 | 🔧 스텁 (내일 API 연결) |
| `CompositeLocationExtractor` | 다중 추출기 체이닝, 중복 제거, 메타데이터 병합 | ✅ 완료 |
| `StaticLocationResolver` | 정적 사전 기반 좌표 해상도 | ✅ 완료 |

## 4. LLM 어댑터 상세 설계

### 4.1 LLMLocationExtractor

```typescript
class LLMLocationExtractor implements LocationExtractor {
  constructor(config: LLMExtractorConfig)
  async extract(content: string): Promise<ExtractedLocation[]>
  parseResponse(responseText: string): LLMExtractionResponse  // public for testing
}
```

**내일 API 연결 시 변경 포인트**: `callLLM()` 메서드에서 `throw` → `fetch()` 호출로 교체

**시스템 프롬프트**: 구조화된 JSON 출력을 요청하여 파싱 안정성 확보
- 원문 이름 + 영문 표준명 동시 추출
- 언어 코드 자동 감지
- 장소 유형 분류 (city/landmark/neighborhood 등)

### 4.2 CompositeLocationExtractor

```typescript
class CompositeLocationExtractor implements LocationExtractor {
  constructor(extractors: LocationExtractor[], fallbackThreshold?: number)
  async extract(content: string): Promise<ExtractedLocation[]>
}
```

**전략**:
- `fallbackThreshold = 0`: 항상 모든 추출기 실행 (기본값)
- `fallbackThreshold = N`: primary가 N개 이상 찾으면 secondary 건너뛰기
- 추출기 실패 시 graceful fallback (에러 무시, 다음 추출기 계속)
- `canonicalName` 기준 중복 제거, 높은 confidence 유지

### 4.3 다국어 지명 → MapLayer 메타데이터 변환 전략

```
LLM 추출: { name: "경복궁", canonicalName: "Gyeongbokgung Palace", lang: "ko" }
    │
    ▼ canonicalName으로 StaticLocationResolver 검색
    │
ResolvedLocation: { name: "경복궁", coordinates: {lat, lng}, displayName: "경복궁", lang: "ko" }
    │
    ▼ StoryConverter에서 MapViewState 생성
    │
StorySection: { location: "경복궁", mapView: { center, zoom, bearing, pitch } }
    │
    ▼ MapLayer에서 렌더링
    │
MapLibre: CARTO positron 타일의 name:ko 필드로 한국어 라벨 표시
```

## 5. MapLibre 다국어 지명 처리 (상세 연구 결과)

### 5.1 현재 구현

MapLayer.tsx는 CARTO positron 스타일(`basemaps.cartocdn.com/gl/positron-gl-style/style.json`)을 사용합니다.
- **벡터 소스**: OpenMapTiles 기반 (`carto.streets/v1`)
- **글리프**: `https://tiles.basemaps.cartocdn.com/fonts/{fontstack}/{range}.pbf`
- **라벨 규칙**: `{name:latin}\n{name:nonlatin}` — 라틴 + 비라틴(한글) 이중 라벨 자동 표시
- **폰트 스택**: "Metropolis Regular", "Noto Sans Regular"

### 5.2 CJK/한글 글리프 렌더링 메커니즘

MapLibre GL JS는 CJK 문자에 **TinySDF** 방식을 사용합니다:
- 서버에서 PBF 글리프를 가져오는 대신, 브라우저 Canvas API로 로컬에서 SDF 생성
- `localIdeographFontFamily` 옵션으로 CJK 글리프 폰트 제어
- 한글(Hangul Syllables, U+AC00-D7AF) 범위 전체 커버

**MapLayer.tsx에 추가 필요**:
```typescript
const map = new maplibregl.Map({
  container: containerRef.current,
  style,
  // ... existing options ...
  // CJK/한글 로컬 렌더링 최적화
  localIdeographFontFamily: 'Noto Sans KR, Apple SD Gothic Neo, Malgun Gothic, sans-serif',
})
```

플랫폼별 폰트 커버리지:
- **macOS/iOS**: Apple SD Gothic Neo (사전설치)
- **Windows**: Malgun Gothic (사전설치)
- **Android**: Noto Sans CJK KR (사전설치)
- **웹 폴백**: `<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap" rel="stylesheet">`

### 5.3 다국어 라벨 전환 전략

#### 방법 1: 스타일 로드 후 text-field 동적 변경 (권장)
```typescript
function setMapLanguage(map: maplibregl.Map, lang: string) {
  const style = map.getStyle()
  if (!style?.layers) return

  for (const layer of style.layers) {
    if (layer.type !== 'symbol') continue
    const textField = layer.layout?.['text-field']
    if (!textField) continue

    map.setLayoutProperty(layer.id, 'text-field', [
      'coalesce',
      ['get', `name:${lang}`],  // 선호 언어
      ['get', 'name'],          // 폴백: 지역 언어
    ])
  }
}

// 사용: map.on('load', () => setMapLanguage(map, 'ko'))
```

#### 방법 2: 이중 언어 라벨 (한국어 + 영어)
```typescript
map.setLayoutProperty(layerId, 'text-field', [
  'format',
  ['coalesce', ['get', 'name:ko'], ['get', 'name']], { 'font-scale': 1.2 },
  '\n', {},
  ['coalesce', ['get', 'name:en'], ['get', 'name']], { 'font-scale': 0.8 },
])
```

#### 방법 3: CARTO 스타일 사전 수정 (초기 로드 시 한국어)
```typescript
async function loadCartoStyleWithKorean() {
  const response = await fetch(
    'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json'
  )
  const style = await response.json()
  style.layers = style.layers.map(layer => {
    if (layer.type === 'symbol' && layer.layout?.['text-field']) {
      return {
        ...layer,
        layout: {
          ...layer.layout,
          'text-field': ['coalesce', ['get', 'name:ko'], ['get', 'name']],
        },
      }
    }
    return layer
  })
  return style
}
```

#### 방법 4: Diplomat 플러그인 (osm-americana)
```typescript
import { Diplomat } from '@osm-americana/diplomat'
const diplomat = new Diplomat({ language: 'ko' })
diplomat.apply(map) // ICU locale 폴백 체인 자동 처리
```

### 5.4 커스텀 스토리 마커/라벨

GPU 가속 심볼 레이어로 다국어 장소 라벨 표시:
```typescript
map.addSource('story-places', {
  type: 'geojson',
  data: {
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [126.977, 37.579] },
      properties: { name_ko: '경복궁', name_en: 'Gyeongbokgung Palace' },
    }],
  },
})

map.addLayer({
  id: 'story-labels',
  type: 'symbol',
  source: 'story-places',
  layout: {
    'text-field': [
      'format',
      ['get', 'name_ko'], { 'font-scale': 1.2 },
      '\n', {},
      ['get', 'name_en'], { 'font-scale': 0.8 },
    ],
    'text-font': ['Noto Sans Regular'],
    'text-size': 14,
    'text-anchor': 'top',
    'text-offset': [0, 0.5],
  },
  paint: {
    'text-color': '#334155',
    'text-halo-color': '#ffffff',
    'text-halo-width': 1.5,
  },
})
```

### 5.5 벡터 타일 다국어 필드

| 제공자 | 한국어 필드 | 지원 언어 수 | 특이사항 |
|--------|-----------|------------|---------|
| OpenMapTiles/MapTiler | `name:ko` | 57개 | `name:latin`, `name:nonlatin` 편의 필드 |
| Protomaps | `name:ko` | 41개 | 스키마 없는 태그 방식 |
| CARTO | `name:ko` | OpenMapTiles 기반 | 현재 사용 중 |

필드 목록: `name`(기본), `name:ko`, `name:en`, `name:ja`, `name:zh`, `name:de`, `name_int`(국제 라틴)

### 5.6 참고 자료

- [MapLibre - Change a map's language](https://maplibre.org/maplibre-gl-js/docs/examples/change-a-maps-language/)
- [MapLibre Style Spec - Expressions](https://maplibre.org/maplibre-style-spec/expressions/)
- [About Text Rendering in MapLibre (Oliver Wipfli)](https://oliverwipfli.ch/about-text-rendering-in-maplibre-2023-10-17/)
- [Diplomat plugin (osm-americana)](https://github.com/osm-americana/diplomat)
- [OpenMapTiles multilingual support](https://openmaptiles.org/languages/)
- [Protomaps localization](https://docs.protomaps.com/basemaps/localization)

## 6. 파일 변경 목록

### 새로 생성
| 파일 | 설명 |
|------|------|
| `src/types/llm.ts` | LLM 추출 어댑터 타입 정의 |
| `src/geo/LLMLocationExtractor.ts` | LLM API 어댑터 (스텁) |
| `src/geo/CompositeLocationExtractor.ts` | 다중 추출기 조합 레이어 |
| `src/test/llm-adapter.test.ts` | LLM 어댑터 + CompositeExtractor 테스트 (12개) |

### 수정
| 파일 | 변경 내용 |
|------|----------|
| `src/types/location.ts` | `LocationSource` 타입 추가, `lang`/`canonicalName`/`displayName` 필드 추가 |
| `src/geo/LocationExtractor.ts` | 한국어 정규식 `{2,}` → `{2,6}`, 다단어 그룹 제거 |
| `src/geo/index.ts` | `LLMLocationExtractor`, `CompositeLocationExtractor` export 추가 |

## 7. 테스트 결과

```
Test Files   9 passed (9)
Tests        106 passed (106)
Duration     3.77s
```

- 기존 94개 테스트: 전체 통과 (한국어 버그 수정 포함)
- 새 LLM 어댑터 테스트 12개: 전체 통과
  - LLM 응답 파싱 (4개)
  - CompositeExtractor 체이닝/중복제거/병합/실패처리 (8개)
- TypeScript 타입 체크: 에러 없음

## 8. 내일 LLM API 연동 시 TODO

1. **`LLMLocationExtractor.callLLM()`**: `throw` → `fetch()` 교체
2. **환경 변수**: `ANTHROPIC_API_KEY` 설정
3. **`geo/index.ts`**: 기본 추출기를 `CompositeLocationExtractor`로 전환
4. **선택적**: `StaticLocationResolver`에 geocoding API fallback 추가
5. **선택적**: MapLayer에 다국어 라벨 전환 로직 추가

```typescript
// geo/index.ts 변경 예시 (내일)
import { CompositeLocationExtractor } from './CompositeLocationExtractor'
import { SimpleLocationExtractor } from './LocationExtractor'
import { LLMLocationExtractor } from './LLMLocationExtractor'

const extractor = new CompositeLocationExtractor([
  new SimpleLocationExtractor(),  // fast heuristic (primary)
  new LLMLocationExtractor({      // LLM API (secondary)
    apiUrl: 'https://api.anthropic.com/v1/messages',
    apiKey: process.env.ANTHROPIC_API_KEY!,
    model: 'claude-sonnet-4-20250514',
  }),
], 0) // fallbackThreshold: 0 = always run both
```

---

*보고서 작성일: 2026-03-08*
*작성: Claude (PM → Architect → Dev → QA 멀티에이전트 워크플로우)*
