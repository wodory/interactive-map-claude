import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { HeroSection } from '@/components/content/HeroSection'
import { IntroSection } from '@/components/content/IntroSection'
import { StoryCard } from '@/components/content/StoryCard'
import { ProgressBar } from '@/components/layout/ProgressBar'
import type { StorySection } from '@/types/story'

// Mock IntersectionObserver as a proper class
class MockIntersectionObserver {
  observe() { return null }
  unobserve() { return null }
  disconnect() { return null }
}
window.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver

describe('HeroSection', () => {
  it('renders title, subtitle, and tagline', () => {
    render(
      <HeroSection
        title="Test Title"
        subtitle="Test Subtitle"
        tagline="Test Tagline"
        heroImage="https://example.com/image.jpg"
      />
    )
    expect(screen.getByText('Test Title')).toBeInTheDocument()
    expect(screen.getByText('Test Subtitle')).toBeInTheDocument()
    expect(screen.getByText('Test Tagline')).toBeInTheDocument()
  })

  it('renders as header element', () => {
    const { container } = render(
      <HeroSection
        title="Title"
        subtitle="Sub"
        tagline="Tag"
        heroImage="https://example.com/image.jpg"
      />
    )
    expect(container.querySelector('header')).toBeInTheDocument()
  })
})

describe('IntroSection', () => {
  it('renders the quote', () => {
    render(<IntroSection quote="The journey begins" />)
    expect(screen.getByText('The journey begins')).toBeInTheDocument()
  })

  it('renders as a blockquote', () => {
    const { container } = render(<IntroSection quote="Test" />)
    expect(container.querySelector('blockquote')).toBeInTheDocument()
  })
})

describe('StoryCard', () => {
  const mockSection: StorySection = {
    id: 'test-section',
    title: 'Test City',
    subtitle: 'A test journey',
    location: 'Test Location',
    content: 'First paragraph.\n\nSecond paragraph.',
    images: [
      { src: 'https://example.com/img.jpg', alt: 'Test image', caption: 'A caption' },
    ],
    mapView: { center: { lng: 10, lat: 40 }, zoom: 10 },
  }

  it('renders section title and location', () => {
    render(<StoryCard section={mockSection} index={0} isActive={false} totalSections={5} />)
    expect(screen.getByText('Test City')).toBeInTheDocument()
    expect(screen.getByText('Test Location')).toBeInTheDocument()
  })

  it('renders subtitle', () => {
    render(<StoryCard section={mockSection} index={0} isActive={false} totalSections={5} />)
    expect(screen.getByText('A test journey')).toBeInTheDocument()
  })

  it('renders content paragraphs', () => {
    render(<StoryCard section={mockSection} index={0} isActive={false} totalSections={5} />)
    expect(screen.getByText('First paragraph.')).toBeInTheDocument()
    expect(screen.getByText('Second paragraph.')).toBeInTheDocument()
  })

  it('renders images with alt text and caption', () => {
    render(<StoryCard section={mockSection} index={0} isActive={false} totalSections={5} />)
    expect(screen.getByAltText('Test image')).toBeInTheDocument()
    expect(screen.getByText('A caption')).toBeInTheDocument()
  })

  it('shows reading indicator when active', () => {
    render(<StoryCard section={mockSection} index={0} isActive={true} totalSections={5} />)
    expect(screen.getByText('Reading')).toBeInTheDocument()
  })

  it('has data-story-section attribute', () => {
    const { container } = render(
      <StoryCard section={mockSection} index={0} isActive={false} totalSections={5} />
    )
    expect(container.querySelector('[data-story-section="test-section"]')).toBeInTheDocument()
  })
})

describe('ProgressBar', () => {
  it('renders location name', () => {
    render(
      <ProgressBar
        progress={0.5}
        activeIndex={2}
        totalSections={10}
        locationName="Paris, France"
      />
    )
    expect(screen.getByText('Paris, France')).toBeInTheDocument()
  })

  it('renders section counter', () => {
    render(
      <ProgressBar
        progress={0.5}
        activeIndex={2}
        totalSections={10}
        locationName="Paris"
      />
    )
    expect(screen.getByText('3/10')).toBeInTheDocument()
  })
})
