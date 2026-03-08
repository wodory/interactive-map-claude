import type { FeedItem } from '@/types/feed'
import type { StoryData, MapViewState } from '@/types/story'
import { SimpleLocationExtractor } from './LocationExtractor'
import { StaticLocationResolver } from './LocationResolver'
import { convertFeedItemToStory } from './StoryConverter'

export { SimpleLocationExtractor } from './LocationExtractor'
export { StaticLocationResolver } from './LocationResolver'
export { convertFeedItemToStory } from './StoryConverter'
export { extractLocationsFromImages } from './EXIFExtractor'
export { LLMLocationExtractor } from './LLMLocationExtractor'
export { CompositeLocationExtractor } from './CompositeLocationExtractor'

const extractor = new SimpleLocationExtractor()
const resolver = new StaticLocationResolver()

/**
 * Convert a FeedItem into StoryData by extracting and resolving locations
 * from the content, then building sections for each resolved location.
 *
 * This is a synchronous wrapper that returns a fallback single-section story.
 * Use buildStoryFromFeedItemAsync for the full multi-section geo pipeline.
 */
export function buildStoryFromFeedItem(item: FeedItem): StoryData {
  return buildFallbackStory(item)
}

/**
 * Full async pipeline: FeedItem -> StoryData
 *
 * 1. Extracts location mentions from tiptap content
 * 2. Resolves location names to GeoPoints using static dictionary
 * 3. Assembles StoryData using convertFeedItemToStory
 */
export async function buildStoryFromFeedItemAsync(
  item: FeedItem,
): Promise<StoryData> {
  const extracted = await extractor.extract(item.content)
  const resolved = await resolver.resolve(extracted)

  if (resolved.length === 0) {
    return buildFallbackStory(item)
  }

  return convertFeedItemToStory(item, resolved)
}

/**
 * Build a single-section fallback story when no locations can be resolved.
 * Centers the map on a default world view.
 */
function buildFallbackStory(item: FeedItem): StoryData {
  const defaultView: MapViewState = {
    center: { lng: 0, lat: 20 },
    zoom: 2,
    bearing: 0,
    pitch: 0,
  }

  return {
    title: item.title,
    subtitle: item.excerpt,
    tagline: '',
    heroImage: '',
    introQuote: item.excerpt,
    sections: [
      {
        id: 'section-0',
        title: item.title,
        location: 'World',
        content: item.excerpt,
        mapView: defaultView,
      },
    ],
    mapStyle: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
    trailColor: '#10b981',
    trailVisitedColor: '#059669',
  }
}
