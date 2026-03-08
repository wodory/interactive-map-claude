import type { ExtractedLocation, LocationExtractor } from '@/types/location'
import type { LLMExtractorConfig, LLMExtractionResponse, LLMExtractionResult } from '@/types/llm'

/**
 * Default system prompt for LLM-based location extraction.
 * Instructs the model to output structured JSON with multilingual place names.
 */
const DEFAULT_SYSTEM_PROMPT = `You are a geographic location extractor. Given text content, identify all geographic locations mentioned (cities, landmarks, neighborhoods, regions, countries).

For each location found, return:
- name: the place name exactly as it appears in the text
- canonicalName: the standard English name for geocoding (e.g. "경복궁" → "Gyeongbokgung Palace")
- lang: ISO 639-1 language code of the original name (e.g. "ko", "en", "ja")
- confidence: your confidence this is a real geographic place (0.0-1.0)
- placeType: one of "city", "landmark", "neighborhood", "region", "country", "other"
- context: ~50 chars of surrounding text

Respond with valid JSON only, in this exact format:
{
  "locations": [...],
  "detectedLanguage": "ko"
}`

/**
 * LLM-based location extractor adapter.
 *
 * Implements the LocationExtractor interface using an LLM API call
 * to extract geographic locations from multilingual text content.
 *
 * This is a stub adapter — the actual API integration will be
 * implemented when the LLM API is available. The interface and
 * conversion logic are fully defined.
 *
 * Usage:
 *   const extractor = new LLMLocationExtractor({
 *     apiUrl: 'https://api.anthropic.com/v1/messages',
 *     apiKey: process.env.ANTHROPIC_API_KEY!,
 *     model: 'claude-sonnet-4-20250514',
 *   })
 *   const locations = await extractor.extract(content)
 */
export class LLMLocationExtractor implements LocationExtractor {
  readonly #config: LLMExtractorConfig

  constructor(config: LLMExtractorConfig) {
    this.#config = {
      maxTokens: 1024,
      systemPrompt: DEFAULT_SYSTEM_PROMPT,
      languageHint: 'auto',
      ...config,
    }
  }

  async extract(content: string): Promise<ExtractedLocation[]> {
    const plainText = extractPlainText(content)
    if (!plainText.trim()) return []

    const response = await this.callLLM(plainText)
    return response.locations.map(result => this.convertToExtractedLocation(result))
  }

  /**
   * Call the LLM API for location extraction.
   * TODO: Implement with actual API call tomorrow.
   * Currently throws to indicate the adapter is not yet connected.
   */
  private async callLLM(text: string): Promise<LLMExtractionResponse> {
    // Build the API request payload
    const _payload = {
      model: this.#config.model,
      max_tokens: this.#config.maxTokens,
      system: this.#config.systemPrompt,
      messages: [
        {
          role: 'user',
          content: this.buildPrompt(text),
        },
      ],
    }

    // TODO: Replace with actual fetch call when API is available
    // const response = await fetch(this.#config.apiUrl, {
    //   method: 'POST',
    //   headers: {
    //     'Content-Type': 'application/json',
    //     'x-api-key': this.#config.apiKey,
    //     'anthropic-version': '2023-06-01',
    //   },
    //   body: JSON.stringify(payload),
    // })
    // const data = await response.json()
    // return this.parseResponse(data)

    throw new Error(
      'LLMLocationExtractor: API not yet connected. ' +
      'Use CompositeLocationExtractor with SimpleLocationExtractor as primary.'
    )
  }

  /**
   * Build the extraction prompt with optional language hint.
   */
  private buildPrompt(text: string): string {
    const langHint = this.#config.languageHint !== 'auto'
      ? `\n\nNote: The text is primarily in ${this.#config.languageHint}.`
      : ''
    return `Extract all geographic locations from this text:${langHint}\n\n---\n${text}\n---`
  }

  /**
   * Parse raw LLM API response into structured extraction result.
   * Handles both direct JSON and text-wrapped JSON responses.
   */
  parseResponse(responseText: string): LLMExtractionResponse {
    // Try to extract JSON from the response (may be wrapped in markdown code blocks)
    const jsonMatch = responseText.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      return { locations: [], detectedLanguage: 'unknown' }
    }

    try {
      const parsed = JSON.parse(jsonMatch[0]) as LLMExtractionResponse
      // Validate and clamp confidence values
      for (const loc of parsed.locations) {
        loc.confidence = Math.max(0, Math.min(1, loc.confidence))
      }
      return parsed
    } catch {
      return { locations: [], detectedLanguage: 'unknown' }
    }
  }

  /**
   * Convert an LLM extraction result to the standard ExtractedLocation format.
   * Maps canonicalName and lang fields for downstream resolution.
   */
  private convertToExtractedLocation(result: LLMExtractionResult): ExtractedLocation {
    return {
      name: result.name,
      source: 'llm',
      confidence: result.confidence,
      context: result.context,
      lang: result.lang,
      canonicalName: result.canonicalName,
      coordinates: result.coordinates
        ? { lat: result.coordinates.lat, lng: result.coordinates.lng }
        : undefined,
    }
  }
}

/**
 * Extract plain text from tiptap JSON content for LLM processing.
 * Simplified version — no need for structured parsing, just text.
 */
function extractPlainText(jsonStr: string): string {
  try {
    const doc = JSON.parse(jsonStr)
    return walkText(doc)
  } catch {
    return jsonStr
  }
}

function walkText(node: Record<string, unknown>): string {
  if (node.type === 'text' && typeof node.text === 'string') {
    return node.text
  }
  if (Array.isArray(node.content)) {
    return (node.content as Record<string, unknown>[])
      .map(walkText)
      .filter(Boolean)
      .join(' ')
  }
  return ''
}
