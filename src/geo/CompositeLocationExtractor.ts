import type { ExtractedLocation, LocationExtractor } from '@/types/location'

/**
 * Composite location extractor that chains multiple extractors.
 *
 * Strategy:
 * - Runs the primary extractor first (fast, heuristic-based)
 * - If it finds fewer locations than the threshold, falls back to
 *   secondary extractors (e.g. LLM-based, slower but more accurate)
 * - Deduplicates results across all extractors by name (case-insensitive)
 * - Merges metadata: keeps higher confidence, preserves lang/canonicalName
 *
 * Usage:
 *   const composite = new CompositeLocationExtractor([
 *     new SimpleLocationExtractor(),  // fast, heuristic
 *     new LLMLocationExtractor(config), // slower, LLM-based
 *   ])
 *   const locations = await composite.extract(content)
 */
export class CompositeLocationExtractor implements LocationExtractor {
  readonly #extractors: LocationExtractor[]
  readonly #fallbackThreshold: number

  /**
   * @param extractors - Ordered list of extractors (primary first)
   * @param fallbackThreshold - Minimum locations from primary before
   *   skipping secondary extractors. Default: 0 (always run all)
   */
  constructor(extractors: LocationExtractor[], fallbackThreshold = 0) {
    if (extractors.length === 0) {
      throw new Error('CompositeLocationExtractor requires at least one extractor')
    }
    this.#extractors = extractors
    this.#fallbackThreshold = fallbackThreshold
  }

  async extract(content: string): Promise<ExtractedLocation[]> {
    const allLocations: ExtractedLocation[] = []
    const seen = new Map<string, ExtractedLocation>()

    for (let i = 0; i < this.#extractors.length; i++) {
      // Skip secondary extractors if primary found enough
      if (i > 0 && this.#fallbackThreshold > 0 && allLocations.length >= this.#fallbackThreshold) {
        break
      }

      let results: ExtractedLocation[]
      try {
        results = await this.#extractors[i].extract(content)
      } catch {
        // If an extractor fails (e.g. LLM API error), skip it
        continue
      }

      for (const loc of results) {
        const key = (loc.canonicalName ?? loc.name).toLowerCase().trim()
        const existing = seen.get(key)

        if (!existing) {
          seen.set(key, loc)
          allLocations.push(loc)
        } else {
          // Merge: keep higher confidence, add missing metadata
          mergeLocation(existing, loc)
        }
      }
    }

    return allLocations
  }
}

/**
 * Merge metadata from a new extraction into an existing one.
 * Keeps the higher confidence and fills in missing fields.
 */
function mergeLocation(existing: ExtractedLocation, incoming: ExtractedLocation): void {
  if (incoming.confidence > existing.confidence) {
    existing.confidence = incoming.confidence
    existing.source = incoming.source
  }
  if (!existing.lang && incoming.lang) {
    existing.lang = incoming.lang
  }
  if (!existing.canonicalName && incoming.canonicalName) {
    existing.canonicalName = incoming.canonicalName
  }
  if (!existing.coordinates && incoming.coordinates) {
    existing.coordinates = incoming.coordinates
  }
}
