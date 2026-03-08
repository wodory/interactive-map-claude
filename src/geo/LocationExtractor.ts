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

/** Location keyword patterns that precede a location name */
const LOCATION_KEYWORDS = [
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
] as const

/**
 * Simple heuristic-based location extractor.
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

    // 2. Extract locations after known keywords (high confidence)
    for (const keyword of LOCATION_KEYWORDS) {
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

    // 3. Extract standalone capitalized multi-word phrases (lower confidence)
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
