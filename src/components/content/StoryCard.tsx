import { useRef, useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import type { StorySection } from '@/types/story'

interface StoryCardProps {
  section: StorySection
  index: number
  isActive: boolean
  totalSections: number
}

export function StoryCard({ section, index, isActive, totalSections }: StoryCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const el = cardRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -10% 0px' }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const isEven = index % 2 === 0

  return (
    <section
      ref={cardRef}
      data-story-section={section.id}
      className={cn(
        'relative py-16 sm:py-24 md:py-32',
        'transition-opacity duration-700',
        isVisible ? 'opacity-100' : 'opacity-0'
      )}
    >
      <div
        className={cn(
          'relative z-10 w-full',
          'max-w-xl',
          isEven ? 'mr-auto' : 'ml-auto',
        )}
      >
        {/* Card container */}
        <div
          className={cn(
            'bg-white/90 backdrop-blur-md rounded-2xl',
            'shadow-xl shadow-slate-900/5',
            'border border-slate-200/60',
            'p-8 sm:p-10 md:p-12',
            'transition-all duration-500',
            isActive
              ? 'ring-2 ring-emerald-500/30 shadow-2xl shadow-emerald-500/5'
              : '',
            isVisible
              ? 'translate-y-0'
              : 'translate-y-12',
            'transition-transform duration-700 ease-out'
          )}
        >
          {/* Location badge */}
          <div className="flex items-center gap-2 mb-6">
            <div className={cn(
              'w-2.5 h-2.5 rounded-full',
              isActive ? 'bg-emerald-500' : 'bg-slate-300',
              'transition-colors duration-500'
            )} />
            <span className="text-xs font-semibold tracking-[0.15em] uppercase text-slate-400">
              {section.location}
            </span>
          </div>

          {/* Title */}
          <h2 className="font-serif text-3xl sm:text-4xl font-light text-slate-900 leading-tight mb-2">
            {section.title}
          </h2>
          {section.subtitle && (
            <p className="text-lg font-serif italic text-slate-500 mb-8">
              {section.subtitle}
            </p>
          )}

          {/* Content paragraphs */}
          <div className="space-y-4">
            {section.content.split('\n\n').map((paragraph, i) => (
              <p key={i} className="text-base leading-relaxed text-slate-600">
                {paragraph.trim()}
              </p>
            ))}
          </div>

          {/* Images */}
          {section.images && section.images.length > 0 && (
            <div className="mt-8 space-y-6">
              {section.images.map((image, i) => (
                <figure key={i} className="group">
                  <div className="overflow-hidden rounded-xl">
                    <img
                      src={image.src}
                      alt={image.alt}
                      loading="lazy"
                      className={cn(
                        'w-full h-auto object-cover',
                        'transition-transform duration-700 ease-out',
                        'group-hover:scale-105'
                      )}
                    />
                  </div>
                  {image.caption && (
                    <figcaption className="mt-3 text-sm italic text-center text-slate-400">
                      {image.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          )}

          {/* Section number */}
          <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs font-mono text-slate-300">
              {String(index + 1).padStart(2, '0')} / {String(totalSections).padStart(2, '0')}
            </span>
            {isActive && (
              <span className="text-xs font-medium text-emerald-500 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Reading
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
