import { cn } from '@/lib/utils'

interface IntroSectionProps {
  quote: string
}

export function IntroSection({ quote }: IntroSectionProps) {
  return (
    <div
      className={cn(
        'relative z-10 flex items-center justify-center',
        'min-h-[60vh] px-8 py-24',
        'bg-slate-900 text-white'
      )}
    >
      <blockquote className="max-w-2xl mx-auto text-center">
        <span className="block text-6xl text-emerald-500/30 font-serif leading-none mb-4">&ldquo;</span>
        <p className="font-serif text-2xl sm:text-3xl md:text-4xl italic leading-relaxed text-slate-200">
          {quote}
        </p>
        <span className="block text-6xl text-emerald-500/30 font-serif leading-none mt-4">&rdquo;</span>
      </blockquote>
    </div>
  )
}
