import type { GeoPoint } from '@/types/story'

/** Raw location extracted from content */
export interface ExtractedLocation {
  name: string           // e.g. "Paris", "Eiffel Tower"
  source: 'text' | 'exif' | 'manual'
  confidence: number     // 0-1
  coordinates?: GeoPoint // if already resolved (e.g. from EXIF)
  context?: string       // surrounding text for context
}

/** Resolved location with coordinates */
export interface ResolvedLocation {
  name: string
  coordinates: GeoPoint
  source: 'text' | 'exif' | 'manual'
}

/** Interface for extracting locations from content */
export interface LocationExtractor {
  extract(content: string): Promise<ExtractedLocation[]>
}

/** Interface for resolving location names to coordinates */
export interface LocationResolver {
  resolve(locations: ExtractedLocation[]): Promise<ResolvedLocation[]>
}
