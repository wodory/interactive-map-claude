import { describe, it, expect } from 'vitest'
import { sampleStory } from '@/data/sampleStory'

describe('Story Data', () => {
  it('has required top-level fields', () => {
    expect(sampleStory.title).toBeTruthy()
    expect(sampleStory.subtitle).toBeTruthy()
    expect(sampleStory.tagline).toBeTruthy()
    expect(sampleStory.heroImage).toBeTruthy()
    expect(sampleStory.introQuote).toBeTruthy()
    expect(sampleStory.mapStyle).toBeTruthy()
    expect(sampleStory.trailColor).toBeTruthy()
    expect(sampleStory.trailVisitedColor).toBeTruthy()
  })

  it('has at least 5 story sections', () => {
    expect(sampleStory.sections.length).toBeGreaterThanOrEqual(5)
  })

  it('each section has required fields', () => {
    for (const section of sampleStory.sections) {
      expect(section.id).toBeTruthy()
      expect(section.title).toBeTruthy()
      expect(section.location).toBeTruthy()
      expect(section.content).toBeTruthy()
      expect(section.mapView).toBeDefined()
      expect(section.mapView.center.lng).toBeTypeOf('number')
      expect(section.mapView.center.lat).toBeTypeOf('number')
      expect(section.mapView.zoom).toBeTypeOf('number')
    }
  })

  it('each section has valid coordinates', () => {
    for (const section of sampleStory.sections) {
      const { lng, lat } = section.mapView.center
      expect(lng).toBeGreaterThanOrEqual(-180)
      expect(lng).toBeLessThanOrEqual(180)
      expect(lat).toBeGreaterThanOrEqual(-90)
      expect(lat).toBeLessThanOrEqual(90)
    }
  })

  it('each section has unique IDs', () => {
    const ids = sampleStory.sections.map(s => s.id)
    const uniqueIds = new Set(ids)
    expect(uniqueIds.size).toBe(ids.length)
  })

  it('path segments have at least 2 points', () => {
    for (const section of sampleStory.sections) {
      if (section.pathSegment) {
        expect(section.pathSegment.length).toBeGreaterThanOrEqual(2)
      }
    }
  })

  it('images have required fields', () => {
    for (const section of sampleStory.sections) {
      if (section.images) {
        for (const image of section.images) {
          expect(image.src).toBeTruthy()
          expect(image.alt).toBeTruthy()
        }
      }
    }
  })
})
