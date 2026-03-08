import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import type { FeedItem } from '@/types/feed'
import { FeedCard } from '@/components/feed/FeedCard'
import { StorageContext } from '@/storage/StorageContext'
import type { StorageAdapter } from '@/storage/StorageAdapter'

// Mock IntersectionObserver
class MockIntersectionObserver {
  observe() { return null }
  unobserve() { return null }
  disconnect() { return null }
}
window.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver

// Mock the geo module (being built in parallel)
vi.mock('@/geo', () => ({
  buildStoryFromFeedItemAsync: vi.fn(() => Promise.resolve({
    title: 'Test Story',
    subtitle: '',
    tagline: '',
    heroImage: '',
    introQuote: '',
    sections: [],
    mapStyle: '',
    trailColor: '#000',
    trailVisitedColor: '#333',
  })),
}))

// Mock StorytellingMap to avoid maplibre-gl in jsdom
vi.mock('@/components/StorytellingMap', () => ({
  StorytellingMap: ({ story }: { story: { title: string } }) => (
    <div data-testid="storytelling-map">{story.title}</div>
  ),
}))

/** Create a storage mock where getById never resolves (simulates slow load). */
function makePendingStorage(): StorageAdapter {
  return {
    getAll: () => new Promise<FeedItem[]>(() => {}),
    getById: () => new Promise<FeedItem | null>(() => {}),
    save: () => Promise.resolve(),
    delete: () => Promise.resolve(),
  }
}

describe('ViewPage', () => {
  it('renders loading state initially', async () => {
    // Dynamic import after mocks are set up
    const { ViewPage } = await import('@/pages/ViewPage')

    // Use a storage mock that never resolves so the loading state persists
    render(
      <StorageContext.Provider value={makePendingStorage()}>
        <MemoryRouter initialEntries={['/view/test-123']}>
          <Routes>
            <Route path="/view/:id" element={<ViewPage />} />
          </Routes>
        </MemoryRouter>
      </StorageContext.Provider>,
    )

    // The spinner should be visible initially (loading state)
    const spinner = document.querySelector('.animate-spin')
    expect(spinner).toBeInTheDocument()
  })

  it('renders back link in error state', async () => {
    const { ViewPage } = await import('@/pages/ViewPage')

    // Render with no id param — useParams returns undefined for id
    render(
      <MemoryRouter initialEntries={['/view/']}>
        <ViewPage />
      </MemoryRouter>,
    )

    // Wait for error state
    const backLink = await screen.findByText('Back to feed')
    expect(backLink).toBeInTheDocument()
    expect(backLink.closest('a')).toHaveAttribute('href', '/')
  })
})

describe('FeedCard link', () => {
  const mockItem: FeedItem = {
    id: 'story-abc',
    title: 'Linked Story',
    excerpt: 'An excerpt.',
    content: '{}',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }

  it('wraps the card in a link to /view/:id', () => {
    render(
      <MemoryRouter>
        <FeedCard item={mockItem} />
      </MemoryRouter>,
    )

    const link = screen.getByText('Linked Story').closest('a')
    expect(link).toHaveAttribute('href', '/view/story-abc')
  })
})
