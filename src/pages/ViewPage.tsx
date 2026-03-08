import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useStorage } from '@/storage/StorageContext'
import { buildStoryFromFeedItemAsync } from '@/geo'
import { StorytellingMap } from '@/components/StorytellingMap'
import type { StoryData } from '@/types/story'

export function ViewPage() {
  const { id } = useParams<{ id: string }>()
  const storage = useStorage()
  const [storyData, setStoryData] = useState<StoryData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!id) {
      setError(true)
      setLoading(false)
      return
    }

    let cancelled = false

    async function load() {
      try {
        const item = await storage.getById(id!)
        if (cancelled) return

        if (!item) {
          setError(true)
          setLoading(false)
          return
        }

        const story = await buildStoryFromFeedItemAsync(item)
        setStoryData(story)
      } catch {
        if (!cancelled) setError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [id, storage])

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50" role="status" aria-label="Loading story">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-500" />
        <span className="sr-only">Loading story...</span>
      </div>
    )
  }

  if (error || !storyData) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-slate-50">
        <p className="text-lg text-slate-600">Story not found</p>
        <Link
          to="/"
          className="text-sm text-emerald-600 underline hover:text-emerald-700"
        >
          Back to feed
        </Link>
      </div>
    )
  }

  return (
    <>
      <Link
        to="/"
        className="fixed top-4 left-4 z-50 flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm text-slate-700 shadow-lg backdrop-blur-md transition-colors hover:bg-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to feed
      </Link>
      <StorytellingMap story={storyData} />
    </>
  )
}
