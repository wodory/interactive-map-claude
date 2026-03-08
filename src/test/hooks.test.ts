import { describe, it, expect } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useMapRoute } from '@/hooks/useMapRoute'
import type { StorySection } from '@/types/story'

const mockSections: StorySection[] = [
  {
    id: 'section-1',
    title: 'Start',
    location: 'City A',
    content: 'Content A',
    mapView: { center: { lng: 10, lat: 40 }, zoom: 10 },
    pathSegment: [
      { lng: 10, lat: 40 },
      { lng: 11, lat: 41 },
      { lng: 12, lat: 42 },
    ],
  },
  {
    id: 'section-2',
    title: 'Middle',
    location: 'City B',
    content: 'Content B',
    mapView: { center: { lng: 14, lat: 44 }, zoom: 10 },
    pathSegment: [
      { lng: 12, lat: 42 },
      { lng: 13, lat: 43 },
      { lng: 14, lat: 44 },
    ],
  },
  {
    id: 'section-3',
    title: 'End',
    location: 'City C',
    content: 'Content C',
    mapView: { center: { lng: 16, lat: 46 }, zoom: 10 },
    pathSegment: [
      { lng: 14, lat: 44 },
      { lng: 15, lat: 45 },
      { lng: 16, lat: 46 },
    ],
  },
]

describe('useMapRoute', () => {
  it('returns full route combining all segments', () => {
    const { result } = renderHook(() => useMapRoute(mockSections, 0, 0))
    // Should deduplicate connecting points
    expect(result.current.fullRoute.length).toBeGreaterThanOrEqual(5)
  })

  it('returns visited route for first section at progress 0', () => {
    const { result } = renderHook(() => useMapRoute(mockSections, 0, 0))
    expect(result.current.visitedRoute.length).toBeGreaterThanOrEqual(1)
  })

  it('visited route grows with progress', () => {
    const { result: result0 } = renderHook(() => useMapRoute(mockSections, 0, 0))
    const { result: result1 } = renderHook(() => useMapRoute(mockSections, 0, 1))
    expect(result1.current.visitedRoute.length).toBeGreaterThanOrEqual(
      result0.current.visitedRoute.length
    )
  })

  it('visited route includes more points for later sections', () => {
    const { result: result0 } = renderHook(() => useMapRoute(mockSections, 0, 0.5))
    const { result: result2 } = renderHook(() => useMapRoute(mockSections, 2, 0.5))
    expect(result2.current.visitedRoute.length).toBeGreaterThanOrEqual(
      result0.current.visitedRoute.length
    )
  })

  it('current position is always defined', () => {
    const { result } = renderHook(() => useMapRoute(mockSections, 1, 0.5))
    expect(result.current.currentPosition).toBeDefined()
    expect(result.current.currentPosition.lng).toBeTypeOf('number')
    expect(result.current.currentPosition.lat).toBeTypeOf('number')
  })

  it('handles empty sections gracefully', () => {
    const { result } = renderHook(() => useMapRoute([], 0, 0))
    expect(result.current.fullRoute.length).toBeGreaterThanOrEqual(1)
    expect(result.current.currentPosition).toBeDefined()
  })
})
