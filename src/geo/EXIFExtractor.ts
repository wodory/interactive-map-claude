import type { ExtractedLocation } from '@/types/location'

/**
 * Extract GPS coordinates from image EXIF data.
 * Uses the exifr library for lightweight, browser-compatible EXIF parsing.
 *
 * Supports:
 * - JPEG/TIFF files with GPS EXIF tags
 * - File objects (from <input type="file">)
 * - ArrayBuffer/Blob
 * - URL strings (fetches and parses)
 *
 * Usage:
 *   const locations = await extractLocationsFromImages(files)
 *   // locations: ExtractedLocation[] with source: 'exif'
 */
export async function extractLocationsFromImages(
  inputs: Array<File | Blob | ArrayBuffer | string>
): Promise<ExtractedLocation[]> {
  const { default: exifr } = await import('exifr')
  const locations: ExtractedLocation[] = []

  for (const input of inputs) {
    try {
      const gps = await exifr.gps(input)
      if (gps && typeof gps.latitude === 'number' && typeof gps.longitude === 'number') {
        const name = getFileName(input) || `Photo (${gps.latitude.toFixed(4)}, ${gps.longitude.toFixed(4)})`
        locations.push({
          name,
          source: 'exif',
          confidence: 1.0,
          coordinates: {
            lat: gps.latitude,
            lng: gps.longitude,
          },
        })
      }
    } catch {
      // Skip files that can't be parsed or have no GPS data
    }
  }

  return locations
}

function getFileName(input: File | Blob | ArrayBuffer | string): string {
  if (input instanceof File) {
    return input.name.replace(/\.[^.]+$/, '')
  }
  if (typeof input === 'string') {
    const parts = input.split('/')
    const last = parts[parts.length - 1]
    return last?.replace(/\.[^.]+$/, '') ?? ''
  }
  return ''
}
