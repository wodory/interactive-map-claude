import { useMemo } from 'react'
import MapLayer from './map/MapLayer'
import { ContentLayer } from './content/ContentLayer'
import { ProgressBar } from './layout/ProgressBar'
import { useScrollProgress } from '@/hooks/useScrollProgress'
import { useMapRoute } from '@/hooks/useMapRoute'
import type { StoryData, MapViewState } from '@/types/story'

interface StorytellingMapProps {
  story: StoryData
}

export function StorytellingMap({ story }: StorytellingMapProps) {
  const { activeIndex, sectionProgress, globalProgress } = useScrollProgress(
    story.sections.length
  )

  const { fullRoute, visitedRoute, currentPosition } = useMapRoute(
    story.sections,
    activeIndex,
    sectionProgress
  )

  const targetView: MapViewState = useMemo(() => {
    const section = story.sections[activeIndex]
    if (!section) {
      return {
        center: { lng: 10, lat: 48 },
        zoom: 5,
      }
    }
    return section.mapView
  }, [story.sections, activeIndex])

  const currentLocation = story.sections[activeIndex]?.location ?? ''

  return (
    <div className="relative min-h-screen">
      {/* Map Layer - fixed background */}
      <MapLayer
        style={story.mapStyle}
        targetView={targetView}
        fullRoute={fullRoute}
        visitedRoute={visitedRoute}
        currentPosition={currentPosition}
        trailColor={story.trailColor}
        trailVisitedColor={story.trailVisitedColor}
      />

      {/* Content Layer - scrollable foreground */}
      <ContentLayer
        story={story}
        activeIndex={activeIndex}
      />

      {/* Progress indicator */}
      <ProgressBar
        progress={globalProgress}
        activeIndex={activeIndex}
        totalSections={story.sections.length}
        locationName={currentLocation}
      />
    </div>
  )
}
