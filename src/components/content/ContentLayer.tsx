import { HeroSection } from './HeroSection'
import { IntroSection } from './IntroSection'
import { StoryCard } from './StoryCard'
import type { StoryData } from '@/types/story'

interface ContentLayerProps {
  story: StoryData
  activeIndex: number
}

export function ContentLayer({ story, activeIndex }: ContentLayerProps) {
  return (
    <div className="relative z-10" role="main">
      {/* Hero */}
      <HeroSection
        title={story.title}
        subtitle={story.subtitle}
        tagline={story.tagline}
        heroImage={story.heroImage}
      />

      {/* Intro Quote */}
      <IntroSection quote={story.introQuote} />

      {/* Story sections */}
      <div className="relative px-6 sm:px-10 md:px-16 lg:px-24 py-16">
        {story.sections.map((section, index) => (
          <StoryCard
            key={section.id}
            section={section}
            index={index}
            isActive={index === activeIndex}
            totalSections={story.sections.length}
          />
        ))}

        {/* Epilogue */}
        <section className="relative z-10 max-w-xl mx-auto py-32 text-center">
          <div className="bg-white/90 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/60 p-12">
            <p className="font-serif text-2xl italic text-slate-500 leading-relaxed mb-6">
              &ldquo;Take only memories, leave only footprints.&rdquo;
            </p>
            <p className="text-sm text-slate-400 tracking-wide">
              &mdash; Chief Seattle
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
