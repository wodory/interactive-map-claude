import type { GeoPoint } from '@/types/story'
import type { ExtractedLocation, LocationResolver, ResolvedLocation } from '@/types/location'

interface LocationEntry {
  name: string
  aliases: string[]
  coordinates: GeoPoint
}

/**
 * Built-in dictionary of major world cities and landmarks.
 * Each entry has a canonical name, optional aliases, and coordinates.
 */
const LOCATION_DATABASE: LocationEntry[] = [
  // --- Europe ---
  { name: 'Paris', aliases: ['paris, france'], coordinates: { lat: 48.8566, lng: 2.3522 } },
  { name: 'London', aliases: ['london, uk', 'london, england'], coordinates: { lat: 51.5074, lng: -0.1278 } },
  { name: 'Berlin', aliases: ['berlin, germany'], coordinates: { lat: 52.52, lng: 13.405 } },
  { name: 'Rome', aliases: ['roma', 'rome, italy'], coordinates: { lat: 41.9028, lng: 12.4964 } },
  { name: 'Barcelona', aliases: ['barcelona, spain'], coordinates: { lat: 41.3874, lng: 2.1686 } },
  { name: 'Amsterdam', aliases: ['amsterdam, netherlands'], coordinates: { lat: 52.3676, lng: 4.9041 } },
  { name: 'Madrid', aliases: ['madrid, spain'], coordinates: { lat: 40.4168, lng: -3.7038 } },
  { name: 'Prague', aliases: ['praha', 'prague, czech republic'], coordinates: { lat: 50.0755, lng: 14.4378 } },
  { name: 'Vienna', aliases: ['wien', 'vienna, austria'], coordinates: { lat: 48.2082, lng: 16.3738 } },
  { name: 'Lisbon', aliases: ['lisboa', 'lisbon, portugal'], coordinates: { lat: 38.7223, lng: -9.1393 } },
  { name: 'Athens', aliases: ['athens, greece'], coordinates: { lat: 37.9838, lng: 23.7275 } },
  { name: 'Istanbul', aliases: ['istanbul, turkey'], coordinates: { lat: 41.0082, lng: 28.9784 } },
  { name: 'Dublin', aliases: ['dublin, ireland'], coordinates: { lat: 53.3498, lng: -6.2603 } },
  { name: 'Munich', aliases: ['muenchen', 'münchen', 'munich, germany'], coordinates: { lat: 48.1351, lng: 11.582 } },
  { name: 'Zurich', aliases: ['zürich', 'zurich, switzerland'], coordinates: { lat: 47.3769, lng: 8.5417 } },
  { name: 'Copenhagen', aliases: ['copenhagen, denmark', 'kobenhavn'], coordinates: { lat: 55.6761, lng: 12.5683 } },
  { name: 'Stockholm', aliases: ['stockholm, sweden'], coordinates: { lat: 59.3293, lng: 18.0686 } },

  // --- Asia ---
  { name: 'Tokyo', aliases: ['tokyo, japan'], coordinates: { lat: 35.6762, lng: 139.6503 } },
  { name: 'Seoul', aliases: ['seoul, south korea'], coordinates: { lat: 37.5665, lng: 126.978 } },
  { name: 'Beijing', aliases: ['beijing, china', 'peking'], coordinates: { lat: 39.9042, lng: 116.4074 } },
  { name: 'Shanghai', aliases: ['shanghai, china'], coordinates: { lat: 31.2304, lng: 121.4737 } },
  { name: 'Bangkok', aliases: ['bangkok, thailand'], coordinates: { lat: 13.7563, lng: 100.5018 } },
  { name: 'Singapore', aliases: ['singapore city'], coordinates: { lat: 1.3521, lng: 103.8198 } },
  { name: 'Hong Kong', aliases: [], coordinates: { lat: 22.3193, lng: 114.1694 } },
  { name: 'Mumbai', aliases: ['bombay', 'mumbai, india'], coordinates: { lat: 19.076, lng: 72.8777 } },
  { name: 'Delhi', aliases: ['new delhi', 'delhi, india'], coordinates: { lat: 28.6139, lng: 77.209 } },
  { name: 'Taipei', aliases: ['taipei, taiwan'], coordinates: { lat: 25.033, lng: 121.5654 } },
  { name: 'Osaka', aliases: ['osaka, japan'], coordinates: { lat: 34.6937, lng: 135.5023 } },
  { name: 'Kyoto', aliases: ['kyoto, japan'], coordinates: { lat: 35.0116, lng: 135.7681 } },
  { name: 'Hanoi', aliases: ['hanoi, vietnam'], coordinates: { lat: 21.0285, lng: 105.8542 } },
  { name: 'Dubai', aliases: ['dubai, uae'], coordinates: { lat: 25.2048, lng: 55.2708 } },

  // --- Americas ---
  { name: 'New York', aliases: ['new york city', 'nyc', 'manhattan'], coordinates: { lat: 40.7128, lng: -74.006 } },
  { name: 'San Francisco', aliases: ['sf', 'san francisco, ca'], coordinates: { lat: 37.7749, lng: -122.4194 } },
  { name: 'Los Angeles', aliases: ['la', 'los angeles, ca'], coordinates: { lat: 34.0522, lng: -118.2437 } },
  { name: 'Chicago', aliases: ['chicago, il'], coordinates: { lat: 41.8781, lng: -87.6298 } },
  { name: 'Miami', aliases: ['miami, fl'], coordinates: { lat: 25.7617, lng: -80.1918 } },
  { name: 'Seattle', aliases: ['seattle, wa'], coordinates: { lat: 47.6062, lng: -122.3321 } },
  { name: 'Washington', aliases: ['washington dc', 'washington d.c.', 'dc'], coordinates: { lat: 38.9072, lng: -77.0369 } },
  { name: 'Boston', aliases: ['boston, ma'], coordinates: { lat: 42.3601, lng: -71.0589 } },
  { name: 'Toronto', aliases: ['toronto, canada'], coordinates: { lat: 43.6532, lng: -79.3832 } },
  { name: 'Mexico City', aliases: ['ciudad de mexico', 'cdmx'], coordinates: { lat: 19.4326, lng: -99.1332 } },
  { name: 'Buenos Aires', aliases: ['buenos aires, argentina'], coordinates: { lat: -34.6037, lng: -58.3816 } },
  { name: 'Rio de Janeiro', aliases: ['rio'], coordinates: { lat: -22.9068, lng: -43.1729 } },
  { name: 'Lima', aliases: ['lima, peru'], coordinates: { lat: -12.0464, lng: -77.0428 } },

  // --- Africa & Oceania ---
  { name: 'Cairo', aliases: ['cairo, egypt'], coordinates: { lat: 30.0444, lng: 31.2357 } },
  { name: 'Cape Town', aliases: ['cape town, south africa'], coordinates: { lat: -33.9249, lng: 18.4241 } },
  { name: 'Sydney', aliases: ['sydney, australia'], coordinates: { lat: -33.8688, lng: 151.2093 } },
  { name: 'Melbourne', aliases: ['melbourne, australia'], coordinates: { lat: -37.8136, lng: 144.9631 } },

  // --- Famous Landmarks ---
  { name: 'Eiffel Tower', aliases: ['tour eiffel'], coordinates: { lat: 48.8584, lng: 2.2945 } },
  { name: 'Colosseum', aliases: ['coliseum', 'roman colosseum'], coordinates: { lat: 41.8902, lng: 12.4922 } },
  { name: 'Statue of Liberty', aliases: ['lady liberty'], coordinates: { lat: 40.6892, lng: -74.0445 } },
  { name: 'Big Ben', aliases: ['elizabeth tower'], coordinates: { lat: 51.5007, lng: -0.1246 } },
  { name: 'Taj Mahal', aliases: [], coordinates: { lat: 27.1751, lng: 78.0421 } },
  { name: 'Great Wall of China', aliases: ['great wall'], coordinates: { lat: 40.4319, lng: 116.5704 } },
  { name: 'Machu Picchu', aliases: [], coordinates: { lat: -13.1631, lng: -72.545 } },
  { name: 'Sagrada Familia', aliases: ['la sagrada familia'], coordinates: { lat: 41.4036, lng: 2.1744 } },
  { name: 'Mount Fuji', aliases: ['fuji', 'fujisan', 'mt fuji'], coordinates: { lat: 35.3606, lng: 138.7274 } },
  { name: 'Santorini', aliases: ['thira'], coordinates: { lat: 36.3932, lng: 25.4615 } },
]

/**
 * Static location resolver using a built-in dictionary.
 * Uses fuzzy matching (lowercase, trim, includes) to match location names.
 *
 * This is the MVP implementation. The LocationResolver interface is designed
 * to be swapped with a geocoding API adapter (e.g. Nominatim, Mapbox) later.
 */
export class StaticLocationResolver implements LocationResolver {
  private readonly entries: LocationEntry[]

  constructor() {
    this.entries = LOCATION_DATABASE
  }

  async resolve(locations: ExtractedLocation[]): Promise<ResolvedLocation[]> {
    const resolved: ResolvedLocation[] = []

    for (const loc of locations) {
      // If the location already has coordinates (e.g. from EXIF), use them directly
      if (loc.coordinates) {
        resolved.push({
          name: loc.name,
          coordinates: loc.coordinates,
          source: loc.source,
        })
        continue
      }

      const match = this.findMatch(loc.name)
      if (match) {
        resolved.push({
          name: loc.name,
          coordinates: match.coordinates,
          source: loc.source,
        })
      }
      // Unknown locations are filtered out (no default coordinate)
    }

    return resolved
  }

  /**
   * Find a matching entry using fuzzy matching:
   * 1. Exact match on canonical name (case-insensitive)
   * 2. Exact match on any alias (case-insensitive)
   * 3. Canonical name or alias includes the query (or vice versa)
   */
  private findMatch(query: string): LocationEntry | undefined {
    const q = query.toLowerCase().trim()

    // Exact match on canonical name
    for (const entry of this.entries) {
      if (entry.name.toLowerCase() === q) {
        return entry
      }
    }

    // Exact match on alias
    for (const entry of this.entries) {
      for (const alias of entry.aliases) {
        if (alias.toLowerCase() === q) {
          return entry
        }
      }
    }

    // Fuzzy: query contains canonical name or vice versa
    // Guard: require minimum 3 chars to avoid false positives (e.g. "la", "sf", "dc")
    for (const entry of this.entries) {
      const name = entry.name.toLowerCase()
      if (name.length >= 3 && q.length >= 3) {
        if (q.includes(name) || name.includes(q)) {
          return entry
        }
      }
    }

    // Fuzzy: query contains alias or vice versa
    for (const entry of this.entries) {
      for (const alias of entry.aliases) {
        const a = alias.toLowerCase()
        if (a.length >= 3 && q.length >= 3) {
          if (q.includes(a) || a.includes(q)) {
            return entry
          }
        }
      }
    }

    return undefined
  }
}
