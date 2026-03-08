import { cn } from '@/lib/utils'

interface ProgressBarProps {
  progress: number
  activeIndex: number
  totalSections: number
  locationName: string
}

export function ProgressBar({ progress, activeIndex, totalSections, locationName }: ProgressBarProps) {
  return (
    <div className="fixed top-0 left-0 right-0 z-50">
      {/* Progress bar */}
      <div
        className="h-1 bg-slate-200/30 backdrop-blur-sm"
        role="progressbar"
        aria-valuenow={Math.round(progress * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Story reading progress"
      >
        <div
          className="h-full bg-emerald-500 transition-all duration-300 ease-out"
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      {/* Location indicator */}
      <div
        className={cn(
          'absolute top-3 right-4',
          'bg-white/90 backdrop-blur-md rounded-full',
          'px-4 py-1.5 shadow-lg shadow-slate-900/5',
          'border border-slate-200/60',
          'flex items-center gap-2',
          'transition-all duration-500',
          progress > 0.05 ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
        )}
      >
        <div className="w-2 h-2 rounded-full bg-emerald-500" />
        <span className="text-xs font-medium text-slate-600">
          {locationName}
        </span>
        <span className="text-xs text-slate-300 ml-1">
          {activeIndex + 1}/{totalSections}
        </span>
      </div>
    </div>
  )
}
