import { describe, it, expect } from 'vitest'
import { LLMLocationExtractor } from '@/geo/LLMLocationExtractor'
import { CompositeLocationExtractor } from '@/geo/CompositeLocationExtractor'
import { SimpleLocationExtractor } from '@/geo/LocationExtractor'
import type { LocationExtractor, ExtractedLocation } from '@/types/location'
import type { LLMExtractionResponse } from '@/types/llm'

// ---------- LLMLocationExtractor response parsing ----------

describe('LLMLocationExtractor', () => {
  const config = {
    apiUrl: 'https://api.example.com',
    apiKey: 'test-key',
    model: 'test-model',
  }

  it('parses valid JSON response', () => {
    const extractor = new LLMLocationExtractor(config)
    const json: LLMExtractionResponse = {
      locations: [
        {
          name: '경복궁',
          canonicalName: 'Gyeongbokgung Palace',
          lang: 'ko',
          confidence: 0.95,
          placeType: 'landmark',
          context: '경복궁을 방문했습니다',
        },
        {
          name: 'Paris',
          canonicalName: 'Paris',
          lang: 'en',
          confidence: 0.99,
          placeType: 'city',
        },
      ],
      detectedLanguage: 'ko',
    }

    const result = extractor.parseResponse(JSON.stringify(json))
    expect(result.locations).toHaveLength(2)
    expect(result.locations[0].name).toBe('경복궁')
    expect(result.locations[0].canonicalName).toBe('Gyeongbokgung Palace')
    expect(result.locations[0].lang).toBe('ko')
    expect(result.detectedLanguage).toBe('ko')
  })

  it('parses JSON wrapped in markdown code blocks', () => {
    const extractor = new LLMLocationExtractor(config)
    const wrapped = '```json\n{"locations": [{"name": "Seoul", "canonicalName": "Seoul", "lang": "en", "confidence": 0.9, "placeType": "city"}], "detectedLanguage": "en"}\n```'

    const result = extractor.parseResponse(wrapped)
    expect(result.locations).toHaveLength(1)
    expect(result.locations[0].name).toBe('Seoul')
  })

  it('returns empty locations for invalid response', () => {
    const extractor = new LLMLocationExtractor(config)
    const result = extractor.parseResponse('This is not JSON at all')
    expect(result.locations).toHaveLength(0)
  })

  it('clamps confidence values to 0-1 range', () => {
    const extractor = new LLMLocationExtractor(config)
    const json = JSON.stringify({
      locations: [
        { name: 'Test', canonicalName: 'Test', lang: 'en', confidence: 1.5, placeType: 'city' },
        { name: 'Test2', canonicalName: 'Test2', lang: 'en', confidence: -0.5, placeType: 'city' },
      ],
      detectedLanguage: 'en',
    })

    const result = extractor.parseResponse(json)
    expect(result.locations[0].confidence).toBe(1)
    expect(result.locations[1].confidence).toBe(0)
  })

  it('throws when extract() is called (API not yet connected)', async () => {
    const extractor = new LLMLocationExtractor(config)
    await expect(extractor.extract('some text')).rejects.toThrow('API not yet connected')
  })
})

// ---------- CompositeLocationExtractor ----------

describe('CompositeLocationExtractor', () => {
  // Mock extractor that returns fixed results
  class MockExtractor implements LocationExtractor {
    private results: ExtractedLocation[]
    constructor(results: ExtractedLocation[]) {
      this.results = results
    }
    async extract(): Promise<ExtractedLocation[]> {
      return this.results
    }
  }

  // Mock extractor that always throws
  class FailingExtractor implements LocationExtractor {
    async extract(): Promise<ExtractedLocation[]> {
      throw new Error('API unavailable')
    }
  }

  it('returns results from a single extractor', async () => {
    const mock = new MockExtractor([
      { name: 'Seoul', source: 'text', confidence: 0.8 },
    ])
    const composite = new CompositeLocationExtractor([mock])
    const results = await composite.extract('test')
    expect(results).toHaveLength(1)
    expect(results[0].name).toBe('Seoul')
  })

  it('chains multiple extractors and deduplicates', async () => {
    const heuristic = new MockExtractor([
      { name: 'Seoul', source: 'text', confidence: 0.7 },
      { name: 'Busan', source: 'text', confidence: 0.6 },
    ])
    const llm = new MockExtractor([
      { name: '서울', source: 'llm', confidence: 0.95, canonicalName: 'Seoul', lang: 'ko' },
      { name: '제주', source: 'llm', confidence: 0.9, canonicalName: 'Jeju', lang: 'ko' },
    ])

    const composite = new CompositeLocationExtractor([heuristic, llm])
    const results = await composite.extract('test')

    // Seoul should be deduplicated (by canonicalName), Busan + Jeju are unique
    expect(results).toHaveLength(3)
    const names = results.map(r => r.name)
    expect(names).toContain('Seoul')
    expect(names).toContain('Busan')
    expect(names).toContain('제주')
  })

  it('merges metadata from duplicate locations', async () => {
    const heuristic = new MockExtractor([
      { name: 'Seoul', source: 'text', confidence: 0.6 },
    ])
    const llm = new MockExtractor([
      { name: '서울', source: 'llm', confidence: 0.95, canonicalName: 'Seoul', lang: 'ko' },
    ])

    const composite = new CompositeLocationExtractor([heuristic, llm])
    const results = await composite.extract('test')

    expect(results).toHaveLength(1)
    // Should merge: higher confidence from LLM, lang from LLM
    expect(results[0].confidence).toBe(0.95)
    expect(results[0].lang).toBe('ko')
  })

  it('skips secondary extractors when primary meets threshold', async () => {
    let llmCalled = false
    const primary = new MockExtractor([
      { name: 'A', source: 'text', confidence: 0.8 },
      { name: 'B', source: 'text', confidence: 0.8 },
    ])
    const secondary: LocationExtractor = {
      async extract() {
        llmCalled = true
        return [{ name: 'C', source: 'llm' as const, confidence: 0.9 }]
      },
    }

    const composite = new CompositeLocationExtractor([primary, secondary], 2)
    const results = await composite.extract('test')

    expect(results).toHaveLength(2)
    expect(llmCalled).toBe(false)
  })

  it('gracefully handles extractor failures', async () => {
    const failing = new FailingExtractor()
    const working = new MockExtractor([
      { name: 'Paris', source: 'text', confidence: 0.8 },
    ])

    const composite = new CompositeLocationExtractor([failing, working])
    const results = await composite.extract('test')

    expect(results).toHaveLength(1)
    expect(results[0].name).toBe('Paris')
  })

  it('works with real SimpleLocationExtractor', async () => {
    const simple = new SimpleLocationExtractor()
    const composite = new CompositeLocationExtractor([simple])
    const results = await composite.extract('We visited Paris and traveled to Tokyo.')
    const names = results.map(r => r.name)
    expect(names).toContain('Paris')
    expect(names).toContain('Tokyo')
  })

  it('requires at least one extractor', () => {
    expect(() => new CompositeLocationExtractor([])).toThrow('requires at least one extractor')
  })
})
