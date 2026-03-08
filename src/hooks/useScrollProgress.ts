import { useState, useEffect, useCallback, useRef } from 'react'

interface ScrollProgress {
  activeIndex: number
  sectionProgress: number
  globalProgress: number
}

export function useScrollProgress(sectionCount: number): ScrollProgress {
  const [progress, setProgress] = useState<ScrollProgress>({
    activeIndex: 0,
    sectionProgress: 0,
    globalProgress: 0,
  })
  const rafRef = useRef<number>(0)

  const handleScroll = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(() => {
      const sections = document.querySelectorAll('[data-story-section]')
      if (sections.length === 0) return

      const viewportHeight = window.innerHeight
      const viewportCenter = viewportHeight * 0.4

      let activeIndex = 0
      let sectionProgress = 0

      sections.forEach((section, index) => {
        const rect = section.getBoundingClientRect()
        const sectionTop = rect.top
        const sectionHeight = rect.height

        if (sectionTop <= viewportCenter) {
          activeIndex = index
          const progressInSection = (viewportCenter - sectionTop) / sectionHeight
          sectionProgress = Math.max(0, Math.min(1, progressInSection))
        }
      })

      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - viewportHeight
      const globalProgress = docHeight > 0 ? Math.max(0, Math.min(1, scrollTop / docHeight)) : 0

      setProgress({ activeIndex, sectionProgress, globalProgress })
    })
  }, [])

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll, { passive: true })
    handleScroll()
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
      cancelAnimationFrame(rafRef.current)
    }
  }, [handleScroll, sectionCount])

  return progress
}
