import { cn } from '@/lib/utils'
import type { SortMode } from '@/types/feed'

interface ViewDropdownProps {
  value: SortMode
  onChange: (mode: SortMode) => void
}

export function ViewDropdown({ value, onChange }: ViewDropdownProps) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as SortMode)}
      aria-label="Sort stories by"
      className={cn(
        'rounded-lg border border-slate-200 bg-white px-3 py-2',
        'text-sm text-slate-700 outline-none',
        'focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500',
        'focus-visible:ring-2 focus-visible:ring-emerald-500',
        'cursor-pointer transition-colors min-h-[40px]',
      )}
    >
      <option value="newest">Latest</option>
      <option value="popular">Popular</option>
    </select>
  )
}
