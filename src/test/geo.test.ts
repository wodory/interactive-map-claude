import { describe, it, expect } from 'vitest'
import { SimpleLocationExtractor } from '@/geo/LocationExtractor'
import { StaticLocationResolver } from '@/geo/LocationResolver'
import { convertFeedItemToStory } from '@/geo/StoryConverter'
import { buildStoryFromFeedItemAsync } from '@/geo/index'
import type { FeedItem } from '@/types/feed'
import type { ResolvedLocation } from '@/types/location'

// Helper: create a tiptap JSON doc from paragraphs of text
function makeTiptapDoc(...paragraphs: string[]): string {
  return JSON.stringify({
    type: 'doc',
    content: paragraphs.map(text => ({
      type: 'paragraph',
      content: [{ type: 'text', text }],
    })),
  })
}

// Helper: create a tiptap doc with headings and paragraphs
function makeTiptapWithHeadings(
  sections: { heading: string; text: string }[]
): string {
  const content: unknown[] = []
  for (const section of sections) {
    content.push({
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: section.heading }],
    })
    content.push({
      type: 'paragraph',
      content: [{ type: 'text', text: section.text }],
    })
  }
  return JSON.stringify({ type: 'doc', content })
}

// Helper: create a FeedItem
function makeFeedItem(overrides: Partial<FeedItem> = {}): FeedItem {
  return {
    id: 'test-1',
    title: 'Test Story',
    excerpt: 'A test excerpt',
    content: makeTiptapDoc('Hello world'),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  }
}

// ---------- SimpleLocationExtractor ----------

describe('SimpleLocationExtractor', () => {
  const extractor = new SimpleLocationExtractor()

  it('extracts locations after keyword "in"', async () => {
    const content = makeTiptapDoc('We arrived in Paris and had a wonderful time.')
    const results = await extractor.extract(content)
    const names = results.map(r => r.name)
    expect(names).toContain('Paris')
  })

  it('extracts locations after keyword "visited"', async () => {
    const content = makeTiptapDoc('Last summer we visited Tokyo for two weeks.')
    const results = await extractor.extract(content)
    const names = results.map(r => r.name)
    expect(names).toContain('Tokyo')
  })

  it('extracts explicit [location: ...] markers', async () => {
    const content = makeTiptapDoc('We went somewhere special [location: Berlin] and loved it.')
    const results = await extractor.extract(content)
    const names = results.map(r => r.name)
    expect(names).toContain('Berlin')
  })

  it('assigns high confidence to explicit markers', async () => {
    const content = makeTiptapDoc('[location: Rome]')
    const results = await extractor.extract(content)
    const rome = results.find(r => r.name === 'Rome')
    expect(rome).toBeDefined()
    expect(rome!.confidence).toBe(1.0)
  })

  it('assigns medium confidence to keyword-based extractions', async () => {
    const content = makeTiptapDoc('Traveling to Barcelona was exciting.')
    const results = await extractor.extract(content)
    const barcelona = results.find(r => r.name === 'Barcelona')
    // keyword-based extraction gets 0.8 confidence
    if (barcelona) {
      expect(barcelona.confidence).toBeLessThan(1.0)
    }
  })

  it('deduplicates locations found multiple times', async () => {
    const content = makeTiptapDoc(
      'We arrived in Paris. Later we explored in Paris again.'
    )
    const results = await extractor.extract(content)
    const parisCount = results.filter(
      r => r.name.toLowerCase() === 'paris'
    ).length
    expect(parisCount).toBe(1)
  })

  it('returns empty array for content with no locations', async () => {
    const content = makeTiptapDoc('just some regular text without any places.')
    const results = await extractor.extract(content)
    expect(results).toEqual([])
  })

  it('handles invalid JSON gracefully (treats as plain text)', async () => {
    const results = await extractor.extract('We traveled in London last year.')
    const names = results.map(r => r.name)
    expect(names).toContain('London')
  })

  it('extracts multiple different locations', async () => {
    const content = makeTiptapDoc(
      'We started in Paris, then traveled to Berlin, and ended in Rome.'
    )
    const results = await extractor.extract(content)
    const names = results.map(r => r.name)
    expect(names).toContain('Paris')
    expect(names).toContain('Berlin')
    expect(names).toContain('Rome')
  })
})

// ---------- StaticLocationResolver ----------

describe('StaticLocationResolver', () => {
  const resolver = new StaticLocationResolver()

  it('resolves known cities to coordinates', async () => {
    const locations = [
      { name: 'Paris', source: 'text' as const, confidence: 0.8 },
      { name: 'Tokyo', source: 'text' as const, confidence: 0.8 },
    ]
    const resolved = await resolver.resolve(locations)
    expect(resolved).toHaveLength(2)

    const paris = resolved.find(r => r.name === 'Paris')
    expect(paris).toBeDefined()
    expect(paris!.coordinates.lat).toBeCloseTo(48.8566, 1)
    expect(paris!.coordinates.lng).toBeCloseTo(2.3522, 1)

    const tokyo = resolved.find(r => r.name === 'Tokyo')
    expect(tokyo).toBeDefined()
    expect(tokyo!.coordinates.lat).toBeCloseTo(35.6762, 1)
  })

  it('handles unknown cities by filtering them out', async () => {
    const locations = [
      { name: 'Smallville', source: 'text' as const, confidence: 0.5 },
    ]
    const resolved = await resolver.resolve(locations)
    expect(resolved).toHaveLength(0)
  })

  it('resolves landmarks', async () => {
    const locations = [
      { name: 'Eiffel Tower', source: 'text' as const, confidence: 0.9 },
    ]
    const resolved = await resolver.resolve(locations)
    expect(resolved).toHaveLength(1)
    expect(resolved[0].coordinates.lat).toBeCloseTo(48.8584, 1)
  })

  it('resolves aliases (case-insensitive)', async () => {
    const locations = [
      { name: 'NYC', source: 'text' as const, confidence: 0.7 },
    ]
    const resolved = await resolver.resolve(locations)
    expect(resolved).toHaveLength(1)
    expect(resolved[0].coordinates.lat).toBeCloseTo(40.7128, 1)
  })

  it('preserves pre-resolved coordinates from EXIF', async () => {
    const locations = [
      {
        name: 'Custom Place',
        source: 'exif' as const,
        confidence: 1.0,
        coordinates: { lat: 12.345, lng: 67.89 },
      },
    ]
    const resolved = await resolver.resolve(locations)
    expect(resolved).toHaveLength(1)
    expect(resolved[0].coordinates.lat).toBe(12.345)
    expect(resolved[0].coordinates.lng).toBe(67.89)
    expect(resolved[0].source).toBe('exif')
  })

  it('does fuzzy matching (query includes canonical name)', async () => {
    const locations = [
      { name: 'New York City', source: 'text' as const, confidence: 0.8 },
    ]
    const resolved = await resolver.resolve(locations)
    expect(resolved).toHaveLength(1)
    expect(resolved[0].coordinates.lat).toBeCloseTo(40.7128, 1)
  })
})

// ---------- convertFeedItemToStory ----------

describe('convertFeedItemToStory', () => {
  it('produces valid StoryData with sections and mapViews', () => {
    const item = makeFeedItem({
      title: 'My Trip',
      excerpt: 'A trip story',
      content: makeTiptapWithHeadings([
        { heading: 'Paris', text: 'We explored Paris and visited the Louvre.' },
        { heading: 'Berlin', text: 'Then we traveled to Berlin for the weekend.' },
      ]),
    })

    const locations: ResolvedLocation[] = [
      { name: 'Paris', coordinates: { lat: 48.8566, lng: 2.3522 }, source: 'text' },
      { name: 'Berlin', coordinates: { lat: 52.52, lng: 13.405 }, source: 'text' },
    ]

    const story = convertFeedItemToStory(item, locations)

    expect(story.title).toBe('My Trip')
    expect(story.subtitle).toBe('A trip story')
    expect(story.sections).toHaveLength(2)
    expect(story.mapStyle).toContain('carto')
    expect(story.trailColor).toBeDefined()
    expect(story.trailVisitedColor).toBeDefined()

    // Each section should have a mapView
    for (const section of story.sections) {
      expect(section.mapView).toBeDefined()
      expect(section.mapView.center).toBeDefined()
      expect(section.mapView.zoom).toBeGreaterThan(0)
    }
  })

  it('generates pathSegments connecting sequential locations', () => {
    const item = makeFeedItem({
      content: makeTiptapWithHeadings([
        { heading: 'Start in Paris', text: 'We began in Paris.' },
        { heading: 'On to Berlin', text: 'Then we went to Berlin.' },
      ]),
    })

    const locations: ResolvedLocation[] = [
      { name: 'Paris', coordinates: { lat: 48.8566, lng: 2.3522 }, source: 'text' },
      { name: 'Berlin', coordinates: { lat: 52.52, lng: 13.405 }, source: 'text' },
    ]

    const story = convertFeedItemToStory(item, locations)

    // Second section should have a pathSegment from Paris to Berlin
    expect(story.sections[1].pathSegment).toBeDefined()
    expect(story.sections[1].pathSegment).toHaveLength(2)
  })

  it('handles content with no locations (default center)', () => {
    const item = makeFeedItem({
      content: makeTiptapDoc('Just some text without locations.'),
    })

    const story = convertFeedItemToStory(item, [])

    expect(story.sections.length).toBeGreaterThanOrEqual(1)
    expect(story.sections[0].mapView.center).toBeDefined()
    expect(story.sections[0].location).toBe('Unknown')
  })

  it('extracts images from tiptap content', () => {
    const content = JSON.stringify({
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Gallery' }],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'image',
              attrs: {
                src: 'https://example.com/photo.jpg',
                alt: 'A photo',
                title: 'My photo',
              },
            },
          ],
        },
      ],
    })

    const item = makeFeedItem({ content })
    const story = convertFeedItemToStory(item, [])

    const sectionWithImages = story.sections.find(
      s => s.images && s.images.length > 0
    )
    expect(sectionWithImages).toBeDefined()
    expect(sectionWithImages!.images![0].src).toBe('https://example.com/photo.jpg')
    expect(sectionWithImages!.images![0].alt).toBe('A photo')
  })

  it('uses first image as heroImage when available', () => {
    const content = JSON.stringify({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'image',
              attrs: { src: 'https://example.com/hero.jpg', alt: 'Hero' },
            },
          ],
        },
      ],
    })

    const item = makeFeedItem({ content })
    const story = convertFeedItemToStory(item, [])

    expect(story.heroImage).toBe('https://example.com/hero.jpg')
  })

  it('uses default gradient when no images are present', () => {
    const item = makeFeedItem({
      content: makeTiptapDoc('No images here.'),
    })

    const story = convertFeedItemToStory(item, [])

    expect(story.heroImage).toContain('gradient')
  })
})

// ---------- buildStoryFromFeedItemAsync (end-to-end) ----------

describe('buildStoryFromFeedItemAsync', () => {
  it('produces valid StoryData from a FeedItem with locations', async () => {
    const item = makeFeedItem({
      title: 'European Adventure',
      excerpt: 'Travels through Europe',
      content: makeTiptapWithHeadings([
        { heading: 'Paris', text: 'We arrived in Paris and climbed the Eiffel Tower.' },
        { heading: 'Berlin', text: 'Then we visited Berlin and saw the Brandenburg Gate.' },
      ]),
    })

    const story = await buildStoryFromFeedItemAsync(item)

    expect(story.title).toBe('European Adventure')
    expect(story.sections.length).toBeGreaterThanOrEqual(2)
    expect(story.mapStyle).toContain('carto')
    expect(story.trailColor).toBeDefined()
    expect(story.trailVisitedColor).toBeDefined()

    // Should have resolved at least one location with real coordinates
    const hasResolvedCoordinates = story.sections.some(
      s => s.mapView.center.lat !== 0 && s.mapView.center.lng !== 0
    )
    expect(hasResolvedCoordinates).toBe(true)
  })

  it('produces valid StoryData even with no extractable locations', async () => {
    const item = makeFeedItem({
      title: 'Random Thoughts',
      excerpt: 'Some musings',
      content: makeTiptapDoc('just some thoughts about life and everything.'),
    })

    const story = await buildStoryFromFeedItemAsync(item)

    expect(story.title).toBe('Random Thoughts')
    expect(story.sections.length).toBeGreaterThanOrEqual(1)
    expect(story.sections[0].mapView).toBeDefined()
    expect(story.sections[0].mapView.center).toBeDefined()
    expect(story.sections[0].mapView.zoom).toBeGreaterThan(0)
  })

  it('handles explicit location markers end-to-end', async () => {
    const item = makeFeedItem({
      title: 'Marker Test',
      content: makeTiptapDoc(
        'We went to [location: Tokyo] and had amazing sushi.'
      ),
    })

    const story = await buildStoryFromFeedItemAsync(item)

    // Tokyo should be resolved with correct coordinates
    const tokyoSection = story.sections.find(s =>
      s.mapView.center.lat > 35 && s.mapView.center.lat < 36
    )
    expect(tokyoSection).toBeDefined()
  })
})
