import { useRef, useEffect, useCallback, memo } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { GeoPoint, MapViewState } from '@/types/story'

interface MapLayerProps {
  style: string
  targetView: MapViewState
  fullRoute: GeoPoint[]
  visitedRoute: GeoPoint[]
  currentPosition: GeoPoint
  trailColor: string
  trailVisitedColor: string
}

function toGeoJSON(points: GeoPoint[]): GeoJSON.Feature<GeoJSON.LineString> {
  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'LineString',
      coordinates: points.map(p => [p.lng, p.lat]),
    },
  }
}

function MapLayer({
  style,
  targetView,
  fullRoute,
  visitedRoute,
  currentPosition,
  trailColor,
  trailVisitedColor,
}: MapLayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const markerRef = useRef<maplibregl.Marker | null>(null)
  const animFrameRef = useRef<number>(0)
  const isInitializedRef = useRef(false)

  const initMap = useCallback(() => {
    if (!containerRef.current || mapRef.current) return

    const map = new maplibregl.Map({
      container: containerRef.current,
      style,
      center: [targetView.center.lng, targetView.center.lat],
      zoom: targetView.zoom,
      pitch: targetView.pitch ?? 0,
      bearing: targetView.bearing ?? 0,
      interactive: false,
      attributionControl: false,
      fadeDuration: 0,
    })

    map.on('load', () => {
      // Full route (dashed trail)
      map.addSource('full-route', {
        type: 'geojson',
        data: toGeoJSON(fullRoute),
      })
      map.addLayer({
        id: 'full-route-line',
        type: 'line',
        source: 'full-route',
        paint: {
          'line-color': trailColor,
          'line-width': 3,
          'line-dasharray': [2, 4],
          'line-opacity': 0.5,
        },
      })

      // Visited route (solid trail)
      map.addSource('visited-route', {
        type: 'geojson',
        data: toGeoJSON(visitedRoute.length >= 2 ? visitedRoute : [visitedRoute[0] ?? fullRoute[0], visitedRoute[0] ?? fullRoute[0]]),
      })
      map.addLayer({
        id: 'visited-route-line',
        type: 'line',
        source: 'visited-route',
        paint: {
          'line-color': trailVisitedColor,
          'line-width': 4,
          'line-opacity': 0.9,
        },
      })

      // Visited route glow
      map.addLayer({
        id: 'visited-route-glow',
        type: 'line',
        source: 'visited-route',
        paint: {
          'line-color': trailVisitedColor,
          'line-width': 12,
          'line-opacity': 0.15,
          'line-blur': 8,
        },
      }, 'visited-route-line')

      // Location dots for each section start
      const locationPoints: GeoJSON.Feature<GeoJSON.Point>[] = fullRoute
        .filter((_, i) => i === 0 || i === fullRoute.length - 1 || i % 3 === 0)
        .map(p => ({
          type: 'Feature',
          properties: {},
          geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
        }))

      map.addSource('location-dots', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: locationPoints },
      })
      map.addLayer({
        id: 'location-dots',
        type: 'circle',
        source: 'location-dots',
        paint: {
          'circle-radius': 4,
          'circle-color': '#ffffff',
          'circle-stroke-width': 2,
          'circle-stroke-color': trailColor,
        },
      })

      isInitializedRef.current = true
    })

    // Current position marker
    const markerEl = document.createElement('div')
    markerEl.className = 'current-position-marker'
    markerEl.innerHTML = `
      <div style="
        width: 18px; height: 18px;
        background: ${trailVisitedColor};
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 0 12px ${trailVisitedColor}80, 0 2px 8px rgba(0,0,0,0.3);
        animation: pulse-marker 2s ease-in-out infinite;
      "></div>
    `
    const marker = new maplibregl.Marker({ element: markerEl })
      .setLngLat([currentPosition.lng, currentPosition.lat])
      .addTo(map)

    markerRef.current = marker
    mapRef.current = map
  }, [style, trailColor, trailVisitedColor])

  // Initialize map
  useEffect(() => {
    initMap()
    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
        isInitializedRef.current = false
      }
    }
  }, [initMap])

  // Update map view on scroll
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    cancelAnimationFrame(animFrameRef.current)
    animFrameRef.current = requestAnimationFrame(() => {
      map.easeTo({
        center: [targetView.center.lng, targetView.center.lat],
        zoom: targetView.zoom,
        pitch: targetView.pitch ?? 0,
        bearing: targetView.bearing ?? 0,
        duration: 1200,
        easing: (t: number) => t * (2 - t), // easeOutQuad
      })
    })
  }, [targetView])

  // Update routes and marker
  useEffect(() => {
    const map = mapRef.current
    if (!map || !isInitializedRef.current) return

    const visitedSource = map.getSource('visited-route') as maplibregl.GeoJSONSource | undefined
    if (visitedSource) {
      const data = visitedRoute.length >= 2
        ? visitedRoute
        : [visitedRoute[0] ?? fullRoute[0], visitedRoute[0] ?? fullRoute[0]]
      visitedSource.setData(toGeoJSON(data))
    }

    const fullSource = map.getSource('full-route') as maplibregl.GeoJSONSource | undefined
    if (fullSource) {
      fullSource.setData(toGeoJSON(fullRoute))
    }

    if (markerRef.current) {
      markerRef.current.setLngLat([currentPosition.lng, currentPosition.lat])
    }
  }, [visitedRoute, fullRoute, currentPosition])

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-full h-full z-0"
      aria-hidden="true"
    />
  )
}

export default memo(MapLayer)
