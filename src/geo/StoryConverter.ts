import type { FeedItem } from '@/types/feed'
import type { ResolvedLocation } from '@/types/location'
import type { GeoPoint, StoryData, StorySection, StoryImage, MapViewState } from '@/types/story'

/** Default center when no locations are found (geographic center of Europe) */
const DEFAULT_CENTER: GeoPoint = { lat: 48.8566, lng: 2.3522 } // Paris

const MAP_STYLE = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json'
const TRAIL_COLOR = '#cbd5e1'
const TRAIL_VISITED_COLOR = '#10b981'
const DEFAULT_HERO_IMAGE = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
const DEFAULT_ZOOM = 10

interface TiptapNode {
  type: string
  content?: TiptapNode[]
  text?: string
  attrs?: Record<string, unknown>
}

interface ParsedSection {
  title: string
  content: string
  images: StoryImage[]
}

/**
 * Parse tiptap JSON to extract sections split by headings.
 * Each heading starts a new section; content before the first heading
 * goes into a default "Introduction" section.
 */
function parseTiptapSections(jsonStr: string): ParsedSection[] {
  let doc: TiptapNode
  try {
    doc = JSON.parse(jsonStr) as TiptapNode
  } catch {
    // If not valid JSON, treat entire content as a single section
    return [{
      title: 'Story',
      content: jsonStr,
      images: [],
    }]
  }

  if (!doc.content || !Array.isArray(doc.content)) {
    return [{
      title: 'Story',
      content: extractNodeText(doc),
      images: [],
    }]
  }

  const sections: ParsedSection[] = []
  let currentTitle = 'Introduction'
  let currentContent = ''
  let currentImages: StoryImage[] = []

  for (const node of doc.content) {
    if (node.type === 'heading') {
      // If we have accumulated content, push the current section
      if (currentContent.trim() || currentImages.length > 0) {
        sections.push({
          title: currentTitle,
          content: currentContent.trim(),
          images: currentImages,
        })
      }
      currentTitle = extractNodeText(node)
      currentContent = ''
      currentImages = []
    } else {
      currentContent += extractNodeText(node) + '\n'
      // Extract images from this node
      const images = extractImagesFromNode(node)
      currentImages.push(...images)
    }
  }

  // Push the final section
  if (currentContent.trim() || currentImages.length > 0 || sections.length === 0) {
    sections.push({
      title: currentTitle,
      content: currentContent.trim(),
      images: currentImages,
    })
  }

  return sections
}

/**
 * Recursively extract plain text from a tiptap node.
 */
function extractNodeText(node: TiptapNode): string {
  if (node.type === 'text' && typeof node.text === 'string') {
    return node.text
  }

  if (Array.isArray(node.content)) {
    return node.content.map(extractNodeText).join('')
  }

  return ''
}

/**
 * Recursively extract image nodes from tiptap content.
 */
function extractImagesFromNode(node: TiptapNode): StoryImage[] {
  const images: StoryImage[] = []

  if (node.type === 'image' && node.attrs) {
    const src = node.attrs.src as string | undefined
    if (src) {
      images.push({
        src,
        alt: (node.attrs.alt as string) || '',
        caption: (node.attrs.title as string) || undefined,
      })
    }
  }

  if (Array.isArray(node.content)) {
    for (const child of node.content) {
      images.push(...extractImagesFromNode(child))
    }
  }

  return images
}

/**
 * Generate a MapViewState centered on a given location.
 */
function makeMapView(coordinates: GeoPoint, zoom: number = DEFAULT_ZOOM): MapViewState {
  return {
    center: coordinates,
    zoom,
  }
}

/**
 * Generate path segments connecting sequential locations.
 * Each segment is a straight line between consecutive locations.
 */
function generatePathSegments(locations: ResolvedLocation[]): GeoPoint[][] {
  if (locations.length < 2) return []

  const segments: GeoPoint[][] = []
  for (let i = 0; i < locations.length - 1; i++) {
    segments.push([locations[i].coordinates, locations[i + 1].coordinates])
  }
  return segments
}

/**
 * Match resolved locations to parsed sections by checking if
 * the location name appears in the section content or title.
 */
function matchLocationToSection(
  section: ParsedSection,
  locations: ResolvedLocation[]
): ResolvedLocation | undefined {
  const sectionText = (section.title + ' ' + section.content).toLowerCase()

  for (const loc of locations) {
    if (sectionText.includes(loc.name.toLowerCase())) {
      return loc
    }
  }

  return undefined
}

/**
 * Convert a FeedItem and its resolved locations into StoryData
 * suitable for the StorytellingMap viewer.
 */
export function convertFeedItemToStory(
  item: FeedItem,
  locations: ResolvedLocation[]
): StoryData {
  const parsedSections = parseTiptapSections(item.content)
  const pathSegments = generatePathSegments(locations)

  const sections: StorySection[] = parsedSections.map((parsed, index) => {
    const matchedLocation = matchLocationToSection(parsed, locations)
    const coordinates = matchedLocation?.coordinates
      ?? locations[Math.min(index, locations.length - 1)]?.coordinates
      ?? DEFAULT_CENTER

    const locationName = matchedLocation?.name
      ?? locations[Math.min(index, locations.length - 1)]?.name
      ?? 'Unknown'

    const section: StorySection = {
      id: `section-${index}`,
      title: parsed.title,
      location: locationName,
      content: parsed.content,
      images: parsed.images.length > 0 ? parsed.images : undefined,
      mapView: makeMapView(coordinates),
    }

    // Attach the path segment leading to this section (if available)
    if (index > 0 && index - 1 < pathSegments.length) {
      section.pathSegment = pathSegments[index - 1]
    }

    return section
  })

  // Extract first image for hero, or use default gradient
  const firstImage = sections.find(s => s.images && s.images.length > 0)?.images?.[0]
  const heroImage = firstImage?.src ?? DEFAULT_HERO_IMAGE

  return {
    title: item.title,
    subtitle: item.excerpt || 'A story',
    tagline: item.excerpt || '',
    heroImage,
    introQuote: '',
    sections,
    mapStyle: MAP_STYLE,
    trailColor: TRAIL_COLOR,
    trailVisitedColor: TRAIL_VISITED_COLOR,
  }
}
