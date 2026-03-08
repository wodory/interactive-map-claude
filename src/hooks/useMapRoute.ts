import { useMemo } from 'react'
import type { GeoPoint, StorySection } from '@/types/story'

interface RouteData {
  fullRoute: GeoPoint[]
  visitedRoute: GeoPoint[]
  currentPosition: GeoPoint
}

function interpolatePoint(p1: GeoPoint, p2: GeoPoint, t: number): GeoPoint {
  return {
    lng: p1.lng + (p2.lng - p1.lng) * t,
    lat: p1.lat + (p2.lat - p1.lat) * t,
  }
}

export function useMapRoute(
  sections: StorySection[],
  activeIndex: number,
  sectionProgress: number
): RouteData {
  return useMemo(() => {
    const allSegments = sections
      .map(s => s.pathSegment ?? [])
      .filter(seg => seg.length > 0)

    const fullRoute: GeoPoint[] = []
    for (const segment of allSegments) {
      for (let i = 0; i < segment.length; i++) {
        const point = segment[i]
        const last = fullRoute[fullRoute.length - 1]
        if (!last || last.lng !== point.lng || last.lat !== point.lat) {
          fullRoute.push(point)
        }
      }
    }

    if (fullRoute.length === 0) {
      const fallback = { lng: 11.2558, lat: 43.7696 }
      return { fullRoute: [fallback], visitedRoute: [fallback], currentPosition: fallback }
    }

    // Calculate visited portion based on active section + progress
    let pointsBeforeCurrent = 0
    for (let i = 0; i < activeIndex && i < allSegments.length; i++) {
      pointsBeforeCurrent += Math.max(0, allSegments[i].length - 1)
    }

    const currentSegment = allSegments[activeIndex] ?? []
    const progressInSegment = sectionProgress * Math.max(0, currentSegment.length - 1)
    const totalVisitedFloat = pointsBeforeCurrent + progressInSegment

    const visitedCount = Math.min(Math.floor(totalVisitedFloat) + 1, fullRoute.length)
    const fractional = totalVisitedFloat - Math.floor(totalVisitedFloat)

    const visitedRoute = fullRoute.slice(0, visitedCount)

    if (fractional > 0 && visitedCount < fullRoute.length) {
      const interpolated = interpolatePoint(
        fullRoute[visitedCount - 1],
        fullRoute[visitedCount],
        fractional
      )
      visitedRoute.push(interpolated)
    }

    const currentPosition = visitedRoute[visitedRoute.length - 1] ?? fullRoute[0]

    return { fullRoute, visitedRoute, currentPosition }
  }, [sections, activeIndex, sectionProgress])
}
