import { useRef, useEffect } from 'react'
import { cn } from '@/lib/utils'

interface HeroSectionProps {
  title: string
  subtitle: string
  tagline: string
  heroImage: string
}

export function HeroSection({ title, subtitle, tagline, heroImage }: HeroSectionProps) {
  const heroRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = heroRef.current
    if (!el) return

    const handleScroll = () => {
      const scrollY = window.scrollY
      const opacity = Math.max(0, 1 - scrollY / (window.innerHeight * 0.6))
      const translate = scrollY * 0.4
      el.style.opacity = String(opacity)
      el.style.transform = `translateY(${translate}px)`
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <header
      className={cn(
        'relative z-10 flex flex-col items-center justify-center',
        'min-h-screen px-6 py-16 text-center text-white',
        'overflow-hidden'
      )}
    >
      {/* Background image or gradient fallback */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          background: heroImage
            ? (heroImage.startsWith('http') ? `url(${heroImage}) center/cover no-repeat` : heroImage)
            : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        }}
      />
      <div className="absolute inset-0 bg-slate-900/60" />

      {/* Content */}
      <div ref={heroRef} className="relative z-10 max-w-3xl mx-auto">
        <p className="text-sm font-semibold tracking-[0.3em] uppercase text-emerald-400 mb-6">
          {subtitle}
        </p>
        <h1 className="font-serif text-5xl sm:text-6xl md:text-7xl font-light leading-tight mb-8">
          {title}
        </h1>
        <p className="text-lg sm:text-xl text-slate-300 leading-relaxed max-w-xl mx-auto">
          {tagline}
        </p>
        <div className="mt-12 animate-bounce">
          <svg className="w-6 h-6 mx-auto text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </div>
      </div>
    </header>
  )
}
