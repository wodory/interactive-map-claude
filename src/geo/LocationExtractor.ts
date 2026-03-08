import type { ExtractedLocation, LocationExtractor } from '@/types/location'

/**
 * Extract plain text from tiptap JSON content.
 * Recursively walks the node tree and concatenates text nodes.
 */
function extractTextFromTiptap(jsonStr: string): string {
  try {
    const doc = JSON.parse(jsonStr)
    return walkNodes(doc)
  } catch {
    // If it's not valid JSON, treat as plain text
    return jsonStr
  }
}

function walkNodes(node: Record<string, unknown>): string {
  if (node.type === 'text' && typeof node.text === 'string') {
    return node.text
  }

  if (Array.isArray(node.content)) {
    const parts: string[] = []
    for (const child of node.content) {
      parts.push(walkNodes(child as Record<string, unknown>))
    }
    // Add newlines between block-level nodes
    const blockTypes = ['paragraph', 'heading', 'blockquote', 'listItem', 'bulletList', 'orderedList']
    if (typeof node.type === 'string' && blockTypes.includes(node.type)) {
      return parts.join('') + '\n'
    }
    return parts.join('')
  }

  return ''
}

/** English location keyword patterns that precede a location name */
const LOCATION_KEYWORDS_EN = [
  'in',
  'at',
  'near',
  'from',
  'to',
  'visited',
  'arrived in',
  'arrived at',
  'traveling to',
  'travelling to',
  'headed to',
  'exploring',
  'explored',
] as const

/**
 * Korean postposition patterns for location extraction.
 * Korean locations are typically followed by particles (조사):
 *   에서 (from), 에 (at/to), 으로/로 (toward), 까지 (until/to),
 *   부터 (from/since), 을/를 (object marker after place)
 */
const KOREAN_LOCATION_PARTICLES = [
  '에서',
  '에',
  '으로',
  '로',
  '까지',
  '부터',
  '을',
  '를',
  '의',
] as const

/**
 * Korean location keywords that PRECEDE a location name.
 */
const KOREAN_LOCATION_KEYWORDS = [
  '방문한',
  '방문했던',
  '도착한',
  '출발한',
  '여행한',
  '거쳐',
  '경유한',
] as const

/**
 * Simple heuristic-based location extractor.
 * Supports both English and Korean text.
 * Designed as a pluggable implementation — can be replaced with an LLM-based extractor.
 */
export class SimpleLocationExtractor implements LocationExtractor {
  async extract(content: string): Promise<ExtractedLocation[]> {
    const text = extractTextFromTiptap(content)
    const locations: ExtractedLocation[] = []
    const seen = new Set<string>()

    // 1. Extract explicit [location: ...] markers (highest confidence)
    const markerRegex = /\[location:\s*([^\]]+)\]/gi
    let match: RegExpExecArray | null
    while ((match = markerRegex.exec(text)) !== null) {
      const name = match[1].trim()
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase())
        locations.push({
          name,
          source: 'text',
          confidence: 1.0,
          context: extractContext(text, match.index, match[0].length),
        })
      }
    }

    // 2. Extract locations after English keywords (high confidence)
    for (const keyword of LOCATION_KEYWORDS_EN) {
      const keywordRegex = new RegExp(
        `\\b${keyword}\\s+((?:[A-Z][a-z]+(?:\\s+(?:of|the|de|la|el|di|du|des)\\s+)?)+(?:[A-Z][a-z]+)*)`,
        'g'
      )
      while ((match = keywordRegex.exec(text)) !== null) {
        const name = match[1].trim()
        if (name && !seen.has(name.toLowerCase()) && name.length > 1) {
          seen.add(name.toLowerCase())
          locations.push({
            name,
            source: 'text',
            confidence: 0.8,
            context: extractContext(text, match.index, match[0].length),
          })
        }
      }
    }

    // 3. Extract Korean locations: "지명+조사" pattern (high confidence)
    //    Korean place names are 2-6 syllable Hangul tokens followed by a particle.
    //    Limiting to {2,6} prevents matching verbs/phrases before the particle.
    for (const particle of KOREAN_LOCATION_PARTICLES) {
      const koreanRegex = new RegExp(
        `([가-힣]{2,6})${particle}`,
        'g'
      )
      while ((match = koreanRegex.exec(text)) !== null) {
        let name = match[1].trim()
        // Filter out common non-location Korean words
        if (isKoreanStopWord(name)) continue
        // Remove common suffixes to normalize (e.g. 서울역 → 서울, 해운대해수욕장 → 해운대)
        name = normalizeKoreanPlaceName(name)
        if (name.length < 2) continue
        if (!seen.has(name.toLowerCase())) {
          seen.add(name.toLowerCase())
          locations.push({
            name,
            source: 'text',
            confidence: 0.8,
            context: extractContext(text, match.index, match[0].length),
          })
        }
      }
    }

    // 4. Extract Korean locations: "keyword+지명" pattern
    for (const keyword of KOREAN_LOCATION_KEYWORDS) {
      const kwRegex = new RegExp(
        `${keyword}\\s*([가-힣]{2,6})`,
        'g'
      )
      while ((match = kwRegex.exec(text)) !== null) {
        let name = normalizeKoreanPlaceName(match[1].trim())
        if (name.length < 2 || isKoreanStopWord(name)) continue
        if (!seen.has(name.toLowerCase())) {
          seen.add(name.toLowerCase())
          locations.push({
            name,
            source: 'text',
            confidence: 0.7,
            context: extractContext(text, match.index, match[0].length),
          })
        }
      }
    }

    // 5. Extract standalone capitalized multi-word phrases (lower confidence)
    const capitalizedRegex = /(?:^|[.!?\n]\s*)([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/g
    while ((match = capitalizedRegex.exec(text)) !== null) {
      const name = match[1].trim()
      if (name && !seen.has(name.toLowerCase()) && name.length > 2) {
        // Filter out common non-location capitalized phrases
        const skipWords = ['the', 'and', 'but', 'for', 'are', 'was', 'were', 'has', 'have', 'had']
        const words = name.split(/\s+/)
        const allMeaningful = words.every(w => !skipWords.includes(w.toLowerCase()))
        if (allMeaningful) {
          seen.add(name.toLowerCase())
          locations.push({
            name,
            source: 'text',
            confidence: 0.4,
            context: extractContext(text, match.index, match[0].length),
          })
        }
      }
    }

    return locations
  }
}

/** Korean stop words that should not be treated as place names */
const KOREAN_STOP_WORDS = new Set([
  '우리', '여기', '거기', '저기', '오늘', '내일', '어제',
  '그곳', '이곳', '저곳', '아침', '저녁', '점심',
  '사람', '친구', '가족', '다음', '처음', '마지막',
  '하루', '이틀', '사흘', '나흘',
  '첫째', '둘째', '셋째', '넷째', '다섯째',
])

function isKoreanStopWord(word: string): boolean {
  return KOREAN_STOP_WORDS.has(word)
}

/** Common suffixes to strip for Korean place name normalization */
const KOREAN_PLACE_SUFFIXES = [
  '해수욕장', '국제공항', '고속도로', '기차역',
  '터미널', '버스정류장', '휴게소',
  '시청', '역전',
  '역', '공항', '항구', '시장', '대학교', '대학',
]

function normalizeKoreanPlaceName(name: string): string {
  // Try stripping known suffixes to get the core place name
  // But only if the remaining part is >= 2 chars
  for (const suffix of KOREAN_PLACE_SUFFIXES) {
    if (name.endsWith(suffix) && name.length > suffix.length + 1) {
      return name.slice(0, -suffix.length)
    }
  }
  return name
}

/**
 * Extract surrounding text for context, up to ~80 chars on each side.
 */
function extractContext(text: string, index: number, length: number): string {
  const start = Math.max(0, index - 80)
  const end = Math.min(text.length, index + length + 80)
  let context = text.slice(start, end).replace(/\n/g, ' ').trim()
  if (start > 0) context = '...' + context
  if (end < text.length) context = context + '...'
  return context
}

export { extractTextFromTiptap }
