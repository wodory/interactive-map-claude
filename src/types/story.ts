export interface GeoPoint {
  lng: number
  lat: number
}

export interface MapViewState {
  center: GeoPoint
  zoom: number
  bearing?: number
  pitch?: number
}

export interface StorySection {
  id: string
  title: string
  subtitle?: string
  location: string
  content: string
  images?: StoryImage[]
  mapView: MapViewState
  pathSegment?: GeoPoint[]
}

export interface StoryImage {
  src: string
  alt: string
  caption?: string
}

export interface StoryData {
  title: string
  subtitle: string
  tagline: string
  heroImage: string
  introQuote: string
  sections: StorySection[]
  mapStyle: string
  trailColor: string
  trailVisitedColor: string
}
