import type { GeoPoint } from '@/types/story'

/** Source of a location extraction */
export type LocationSource = 'text' | 'exif' | 'manual' | 'llm'

/** Raw location extracted from content */
export interface ExtractedLocation {
  name: string           // e.g. "Paris", "Eiffel Tower", "경복궁"
  source: LocationSource
  confidence: number     // 0-1
  coordinates?: GeoPoint // if already resolved (e.g. from EXIF)
  context?: string       // surrounding text for context
  /** ISO language code of the extracted name (e.g. 'ko', 'en', 'ja') */
  lang?: string
  /** Canonical English name provided by LLM for multilingual resolution */
  canonicalName?: string
}

/** Resolved location with coordinates */
export interface ResolvedLocation {
  name: string
  coordinates: GeoPoint
  source: LocationSource
  /** Display name for map labels (may differ from search name) */
  displayName?: string
  /** ISO language code of the display name */
  lang?: string
}

/** Interface for extracting locations from content */
export interface LocationExtractor {
  extract(content: string): Promise<ExtractedLocation[]>
}

/** Interface for resolving location names to coordinates */
export interface LocationResolver {
  resolve(locations: ExtractedLocation[]): Promise<ResolvedLocation[]>
}
