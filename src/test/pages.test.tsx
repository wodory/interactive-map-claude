import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { FeedTopBar } from '@/components/feed/FeedTopBar'
import { FeedCard } from '@/components/feed/FeedCard'
import { ViewDropdown } from '@/components/feed/ViewDropdown'
import type { FeedItem } from '@/types/feed'

// Mock IntersectionObserver as a proper class
class MockIntersectionObserver {
  observe() { return null }
  unobserve() { return null }
  disconnect() { return null }
}
window.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver

describe('FeedTopBar', () => {
  it('renders write button and dropdown', () => {
    render(
      <MemoryRouter>
        <FeedTopBar sortMode="newest" onSortChange={() => {}} />
      </MemoryRouter>,
    )
    expect(screen.getByText('Write')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Latest')).toBeInTheDocument()
  })

  it('write button links to /write', () => {
    render(
      <MemoryRouter>
        <FeedTopBar sortMode="newest" onSortChange={() => {}} />
      </MemoryRouter>,
    )
    const writeLink = screen.getByText('Write').closest('a')
    expect(writeLink).toHaveAttribute('href', '/write')
  })
})

describe('FeedCard', () => {
  const mockItem: FeedItem = {
    id: 'test-id-1',
    title: 'My Test Story',
    excerpt: 'This is a short excerpt of the story content.',
    content: '{}',
    createdAt: Date.now() - 3_600_000, // 1 hour ago
    updatedAt: Date.now(),
  }

  it('renders title, excerpt, and date', () => {
    render(
      <MemoryRouter>
        <FeedCard item={mockItem} />
      </MemoryRouter>,
    )
    expect(screen.getByText('My Test Story')).toBeInTheDocument()
    expect(screen.getByText('This is a short excerpt of the story content.')).toBeInTheDocument()
    expect(screen.getByText('1h ago')).toBeInTheDocument()
  })

  it('renders delete button when onDelete is provided', () => {
    const onDelete = vi.fn()
    render(
      <MemoryRouter>
        <FeedCard item={mockItem} onDelete={onDelete} />
      </MemoryRouter>,
    )
    expect(screen.getByLabelText('Delete story')).toBeInTheDocument()
  })

  it('does not render delete button when onDelete is not provided', () => {
    render(
      <MemoryRouter>
        <FeedCard item={mockItem} />
      </MemoryRouter>,
    )
    expect(screen.queryByLabelText('Delete')).not.toBeInTheDocument()
  })
})

describe('ViewDropdown', () => {
  it('renders options', () => {
    render(<ViewDropdown value="newest" onChange={() => {}} />)
    expect(screen.getByDisplayValue('Latest')).toBeInTheDocument()
    expect(screen.getByText('Popular')).toBeInTheDocument()
  })

  it('reflects the current value', () => {
    render(<ViewDropdown value="popular" onChange={() => {}} />)
    expect(screen.getByDisplayValue('Popular')).toBeInTheDocument()
  })
})
