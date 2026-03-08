/**
 * Types for LLM-based location extraction adapter.
 *
 * The LLM extraction pipeline:
 *   1. Content text → LLM API call → LLMExtractionResult[]
 *   2. LLMExtractionResult → ExtractedLocation (with lang, canonicalName)
 *   3. ExtractedLocation → LocationResolver → ResolvedLocation
 *   4. ResolvedLocation → StoryConverter → StoryData (MapViewState)
 *
 * The canonicalName field bridges multilingual names to the static resolver
 * or geocoding API. For example:
 *   { name: "경복궁", canonicalName: "Gyeongbokgung", lang: "ko" }
 */

/** Configuration for the LLM extraction adapter */
export interface LLMExtractorConfig {
  /** API endpoint URL */
  apiUrl: string
  /** API key (loaded from env at runtime) */
  apiKey: string
  /** Model identifier (e.g. 'claude-sonnet-4-20250514') */
  model: string
  /** Maximum tokens for the response */
  maxTokens?: number
  /** System prompt override for location extraction */
  systemPrompt?: string
  /** ISO language hint for extraction (e.g. 'ko', 'en', 'auto') */
  languageHint?: string
}

/** A single location extracted by the LLM */
export interface LLMExtractionResult {
  /** Place name as it appears in the text */
  name: string
  /** Canonical English name for geocoding resolution */
  canonicalName: string
  /** ISO 639-1 language code of the original name */
  lang: string
  /** LLM's confidence in this being a real place (0-1) */
  confidence: number
  /** Type of place: city, landmark, neighborhood, region, country */
  placeType: 'city' | 'landmark' | 'neighborhood' | 'region' | 'country' | 'other'
  /** Surrounding text context */
  context?: string
  /** Optional coordinates if the LLM can provide them */
  coordinates?: { lat: number; lng: number }
}

/** Full response from the LLM extraction API */
export interface LLMExtractionResponse {
  locations: LLMExtractionResult[]
  /** Detected primary language of the content */
  detectedLanguage: string
  /** Processing metadata */
  metadata?: {
    model: string
    tokensUsed: number
    processingTimeMs: number
  }
}

/**
 * Strategy for resolving multilingual place names to map metadata.
 *
 * Resolution priority:
 * 1. Pre-resolved coordinates from LLM (if provided with high confidence)
 * 2. canonicalName → StaticLocationResolver (fast, offline)
 * 3. canonicalName → Geocoding API (Nominatim/Mapbox, online fallback)
 * 4. Original name → Geocoding API with language hint
 */
export type ResolutionStrategy = 'static-only' | 'static-then-geocode' | 'llm-coordinates'
