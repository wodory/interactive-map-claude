import type { FeedItem } from '@/types/feed'
import type { ResolvedLocation } from '@/types/location'
import type { GeoPoint, StoryData, StorySection, StoryImage, MapViewState } from '@/types/story'

/** Default center when no locations are found (geographic center of Europe) */
const DEFAULT_CENTER: GeoPoint = { lat: 48.8566, lng: 2.3522 } // Paris

const MAP_STYLE = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json'
const TRAIL_COLOR = '#cbd5e1'
const TRAIL_VISITED_COLOR = '#10b981'
const DEFAULT_HERO_GRADIENT = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
const DEFAULT_ZOOM = 11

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
 * If no headings exist, splits by location mentions.
 */
function parseTiptapSections(jsonStr: string, locations: ResolvedLocation[]): ParsedSection[] {
  let doc: TiptapNode
  try {
    doc = JSON.parse(jsonStr) as TiptapNode
  } catch {
    return splitPlainTextBySections(jsonStr, locations)
  }

  if (!doc.content || !Array.isArray(doc.content)) {
    return splitPlainTextBySections(extractNodeText(doc), locations)
  }

  const hasHeadings = doc.content.some(node => node.type === 'heading')

  if (hasHeadings) {
    return parseTiptapByHeadings(doc)
  }

  const text = extractNodeText(doc)
  const images = extractAllImages(doc)
  return splitPlainTextBySections(text, locations, images)
}

function parseTiptapByHeadings(doc: TiptapNode): ParsedSection[] {
  const sections: ParsedSection[] = []
  let currentTitle = 'Introduction'
  let currentContent = ''
  let currentImages: StoryImage[] = []

  for (const node of doc.content!) {
    if (node.type === 'heading') {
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
      const images = extractImagesFromNode(node)
      currentImages.push(...images)
    }
  }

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
 * Split plain text into sections based on location mentions.
 */
function splitPlainTextBySections(
  text: string,
  locations: ResolvedLocation[],
  existingImages: StoryImage[] = [],
): ParsedSection[] {
  if (locations.length <= 1) {
    return [{
      title: locations[0]?.name ?? 'Story',
      content: text,
      images: existingImages,
    }]
  }

  const mentions: { name: string; index: number }[] = []
  const lowerText = text.toLowerCase()

  for (const loc of locations) {
    const idx = lowerText.indexOf(loc.name.toLowerCase())
    if (idx >= 0) {
      mentions.push({ name: loc.name, index: idx })
    }
  }

  mentions.sort((a, b) => a.index - b.index)

  if (mentions.length <= 1) {
    return [{
      title: mentions[0]?.name ?? locations[0]?.name ?? 'Story',
      content: text,
      images: existingImages,
    }]
  }

  const sections: ParsedSection[] = []
  for (let i = 0; i < mentions.length; i++) {
    const start = mentions[i].index
    const end = i < mentions.length - 1 ? mentions[i + 1].index : text.length
    const sectionText = text.slice(start, end).trim()

    sections.push({
      title: mentions[i].name,
      content: sectionText,
      images: i === 0 ? existingImages : [],
    })
  }

  if (mentions[0].index > 0) {
    const preamble = text.slice(0, mentions[0].index).trim()
    if (preamble) {
      sections[0].content = preamble + '\n\n' + sections[0].content
    }
  }

  return sections
}

function extractNodeText(node: TiptapNode): string {
  if (node.type === 'text' && typeof node.text === 'string') {
    return node.text
  }

  if (Array.isArray(node.content)) {
    return node.content.map(extractNodeText).join('')
  }

  return ''
}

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

function extractAllImages(doc: TiptapNode): StoryImage[] {
  return extractImagesFromNode(doc)
}

/**
 * Generate a MapViewState with cinematic bearing and pitch.
 * Varies bearing and pitch per section index for visual interest.
 */
function makeMapView(coordinates: GeoPoint, sectionIndex: number, totalSections: number): MapViewState {
  const bearingPattern = [-15, 20, -10, 25, -20, 15, -30, 10, 5, -25]
  const bearing = bearingPattern[sectionIndex % bearingPattern.length]

  const progress = totalSections > 1 ? sectionIndex / (totalSections - 1) : 0.5
  const basePitch = 35
  const pitchVariation = 15
  const pitch = basePitch + Math.sin(progress * Math.PI) * pitchVariation

  const zoomVariation = [0, -0.5, 0.5, -1, 1, 0, -0.5, 0.5]
  const zoom = DEFAULT_ZOOM + (zoomVariation[sectionIndex % zoomVariation.length] ?? 0)

  return {
    center: coordinates,
    zoom: Math.round(zoom * 10) / 10,
    bearing: Math.round(bearing),
    pitch: Math.round(pitch),
  }
}

/**
 * Generate path segments with intermediate waypoints for smoother trails.
 */
function generatePathSegments(locations: ResolvedLocation[]): GeoPoint[][] {
  if (locations.length < 2) return []

  const segments: GeoPoint[][] = []
  for (let i = 0; i < locations.length - 1; i++) {
    const from = locations[i].coordinates
    const to = locations[i + 1].coordinates

    const midLat = (from.lat + to.lat) / 2
    const midLng = (from.lng + to.lng) / 2

    const dLat = to.lat - from.lat
    const dLng = to.lng - from.lng
    const dist = Math.sqrt(dLat * dLat + dLng * dLng)

    if (dist < 0.001) {
      segments.push([from, to])
      continue
    }

    const offsetScale = dist * 0.1 * (i % 2 === 0 ? 1 : -1)
    const waypoint: GeoPoint = {
      lat: midLat + (-dLng / dist) * offsetScale,
      lng: midLng + (dLat / dist) * offsetScale,
    }

    segments.push([from, waypoint, to])
  }
  return segments
}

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
  const parsedSections = parseTiptapSections(item.content, locations)
  const pathSegments = generatePathSegments(locations)
  const totalSections = parsedSections.length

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
      mapView: makeMapView(coordinates, index, totalSections),
    }

    if (index > 0 && index - 1 < pathSegments.length) {
      section.pathSegment = pathSegments[index - 1]
    }

    return section
  })

  const firstImage = sections.find(s => s.images && s.images.length > 0)?.images?.[0]
  const heroImage = firstImage?.src ?? ''

  const introQuote = item.excerpt && item.excerpt.length > 10 ? item.excerpt : ''

  return {
    title: item.title,
    subtitle: item.excerpt || 'A story',
    tagline: item.excerpt || '',
    heroImage,
    introQuote,
    sections,
    mapStyle: MAP_STYLE,
    trailColor: TRAIL_COLOR,
    trailVisitedColor: TRAIL_VISITED_COLOR,
  }
}

export { DEFAULT_HERO_GRADIENT }
